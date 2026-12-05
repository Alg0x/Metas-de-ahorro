import { describe, expect, it } from 'vitest';
import {
  buildClonedMonthEntries,
  calculatePeriodSummary,
  canCloneFromMonth,
  shiftYearMonth,
} from '../budgetCalculations';
import { createEmptyBudgetData } from '../../types/budget';
import type { SavingsGoal, SavingsTransaction } from '../../types/savings';

describe('budgetCalculations', () => {
  it('shifts YearMonth across year boundaries cleanly', () => {
    expect(shiftYearMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftYearMonth('2026-01', -1)).toBe('2025-12');
  });

  it('computes cash flow, envelope health, and linked goal allocations isolated by currency', () => {
    const budget = createEmptyBudgetData();
    budget.periods.push({
      month: '2026-12',
      limits: [
        { categoryId: 'alimentacion', currency: 'DOP', limitAmount: 10000 },
        { categoryId: 'transporte', currency: 'DOP', limitAmount: 4000 },
      ],
      createdAt: '2026-12-01T00:00:00.000Z',
    });

    budget.incomes.push(
      {
        id: 'inc-1',
        periodMonth: '2026-12',
        name: 'Quincena',
        amount: 30000,
        currency: 'DOP',
        date: '2026-12-15',
        isFixed: true,
        createdAt: '2026-12-15T10:00:00.000Z',
      },
      {
        id: 'inc-2',
        periodMonth: '2026-12',
        name: 'Trabajo FIXZ',
        amount: 100,
        currency: 'USD',
        date: '2026-12-16',
        isFixed: false,
        createdAt: '2026-12-16T10:00:00.000Z',
      },
    );

    budget.expenses.push(
      {
        id: 'exp-1',
        periodMonth: '2026-12',
        categoryId: 'alimentacion',
        amount: 8500, // 85% -> warning
        currency: 'DOP',
        date: '2026-12-16',
        createdAt: '2026-12-16T12:00:00.000Z',
      },
      {
        id: 'exp-2',
        periodMonth: '2026-12',
        categoryId: 'transporte',
        amount: 4500, // >100% -> exceeded
        currency: 'DOP',
        date: '2026-12-17',
        createdAt: '2026-12-17T12:00:00.000Z',
      },
    );

    const goals: SavingsGoal[] = [
      {
        id: 'g-mac',
        name: 'MacBook',
        targetAmount: 60000,
        currency: 'DOP',
        category: 'tecnologia',
        color: 'violet',
        status: 'active',
        createdAt: '2026-12-01T00:00:00.000Z',
      },
    ];

    const transactions: SavingsTransaction[] = [
      {
        id: 'tx-1',
        goalId: 'g-mac',
        type: 'deposit',
        amount: 5000,
        date: '2026-12-15',
        budgetPeriodMonth: '2026-12',
        createdAt: '2026-12-15T11:00:00.000Z',
      },
      {
        id: 'tx-external',
        goalId: 'g-mac',
        type: 'deposit',
        amount: 2000,
        date: '2026-12-15',
        // Not linked to budget period -> must NOT reduce monthly available cash
        createdAt: '2026-12-15T11:05:00.000Z',
      },
    ];

    const dop = calculatePeriodSummary('2026-12', 'DOP', budget, goals, transactions);
    expect(dop.totalIncome).toBe(30000);
    expect(dop.totalExpenses).toBe(13000);
    expect(dop.assignedToGoals).toBe(5000);
    expect(dop.availableAmount).toBe(12000);

    const food = dop.categories.find((c) => c.category.id === 'alimentacion')!;
    expect(food.health).toBe('warning');
    expect(food.rawPercentage).toBe(85);

    const transport = dop.categories.find((c) => c.category.id === 'transporte')!;
    expect(transport.health).toBe('exceeded');

    // USD lane remains completely isolated
    const usd = calculatePeriodSummary('2026-12', 'USD', budget, goals, transactions);
    expect(usd.totalIncome).toBe(100);
    expect(usd.totalExpenses).toBe(0);
    expect(usd.assignedToGoals).toBe(0);
    expect(usd.availableAmount).toBe(100);
  });

  it('clones fixed incomes, fixed expenses, and category limits into an empty target month', () => {
    const budget = createEmptyBudgetData();
    budget.periods.push({
      month: '2026-12',
      limits: [{ categoryId: 'vivienda', currency: 'DOP', limitAmount: 12000 }],
      createdAt: '2026-12-01T00:00:00.000Z',
    });
    budget.incomes.push(
      {
        id: 'i-fixed',
        periodMonth: '2026-12',
        name: 'Quincena',
        amount: 25000,
        currency: 'DOP',
        date: '2026-12-15',
        isFixed: true,
        createdAt: '2026-12-15T00:00:00.000Z',
      },
      {
        id: 'i-extra',
        periodMonth: '2026-12',
        name: 'Extra puntual',
        amount: 3000,
        currency: 'DOP',
        date: '2026-12-20',
        isFixed: false,
        createdAt: '2026-12-20T00:00:00.000Z',
      },
    );
    budget.expenses.push({
      id: 'e-fixed',
      periodMonth: '2026-12',
      categoryId: 'vivienda',
      amount: 12000,
      currency: 'DOP',
      date: '2026-12-05',
      isFixed: true,
      createdAt: '2026-12-05T00:00:00.000Z',
    });

    expect(canCloneFromMonth('2026-12', '2027-01', budget)).toBe(true);

    let seq = 0;
    const cloned = buildClonedMonthEntries(
      '2026-12',
      '2027-01',
      budget,
      () => `new-${++seq}`,
    );

    expect(cloned.period?.month).toBe('2027-01');
    expect(cloned.period?.limits).toHaveLength(1);
    expect(cloned.incomes).toHaveLength(1);
    expect(cloned.incomes[0].name).toBe('Quincena');
    expect(cloned.incomes[0].periodMonth).toBe('2027-01');
    expect(cloned.expenses).toHaveLength(1);
    expect(cloned.expenses[0].periodMonth).toBe('2027-01');
  });
});
