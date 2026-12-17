import { describe, expect, it } from 'vitest';
import {
  buildClonedMonthEntries,
  calculateDashboardSnapshot,
  calculatePeriodSummary,
  canCloneFromMonth,
  getRecentConceptsForCategory,
} from '../budgetCalculations';
import { buildBudgetCsv, sanitizeCsvText } from '../exportCsv';
import { createEmptyBudgetData } from '../../types/budget';
import type { SavingsGoal, SavingsTransaction } from '../../types/savings';

const goal: SavingsGoal = {
  id: 'g-emerg',
  name: 'Emergencia',
  targetAmount: 50000,
  currency: 'DOP',
  category: 'emergencia',
  color: 'emerald',
  status: 'active',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const tx = (
  id: string,
  type: 'deposit' | 'withdrawal',
  amount: number,
  budgetPeriodMonth?: string,
): SavingsTransaction => ({
  id,
  goalId: goal.id,
  type,
  amount,
  date: '2026-12-10',
  createdAt: `2026-12-10T10:0${id.length}:00.000Z`,
  budgetPeriodMonth,
});

describe('goal withdrawals linked to the budget', () => {
  it('keeps the arithmetic coherent and the segmented bar honest', () => {
    const budget = createEmptyBudgetData();
    budget.incomes.push({
      id: 'i1',
      periodMonth: '2026-12',
      name: 'Quincena',
      amount: 10000,
      currency: 'DOP',
      date: '2026-12-01',
      createdAt: '2026-12-01T00:00:00.000Z',
    });
    budget.expenses.push({
      id: 'e1',
      periodMonth: '2026-12',
      categoryId: 'alimentacion',
      amount: 11000,
      currency: 'DOP',
      date: '2026-12-05',
      createdAt: '2026-12-05T00:00:00.000Z',
    });

    const txs = [tx('d', 'deposit', 5000), tx('wd', 'withdrawal', 2000, '2026-12')];
    const s = calculatePeriodSummary('2026-12', 'DOP', budget, [goal], txs);

    expect(s.withdrawnFromGoals).toBe(2000);
    expect(s.assignedToGoals).toBe(0);
    expect(s.availableAmount).toBe(1000);
    // Displayed numbers must reconcile: income + from-goals - spent - to-goals = available
    expect(s.totalIncome + s.withdrawnFromGoals - s.totalExpenses - s.assignedToGoals).toBe(
      s.availableAmount,
    );
    expect(s.freeSharePct).toBeGreaterThan(0);
  });
});

describe('envelopes without a limit', () => {
  it('are neutral (no fake 100% bar / alert colour)', () => {
    const budget = createEmptyBudgetData();
    budget.expenses.push({
      id: 'e1',
      periodMonth: '2026-12',
      categoryId: 'salud',
      amount: 50,
      currency: 'DOP',
      date: '2026-12-05',
      createdAt: '2026-12-05T00:00:00.000Z',
    });
    const s = calculatePeriodSummary('2026-12', 'DOP', budget, [], []);
    const salud = s.categories.find((c) => c.category.id === 'salud')!;
    expect(salud.health).toBe('unbudgeted');
    expect(salud.barPercentage).toBe(0);
  });
});

describe('month cloning is idempotent and not blocked by stray entries', () => {
  const buildBudget = () => {
    const budget = createEmptyBudgetData();
    budget.incomes.push({
      id: 'i-fixed',
      periodMonth: '2026-12',
      name: 'Quincena',
      amount: 25000,
      currency: 'DOP',
      date: '2026-12-15',
      isFixed: true,
      createdAt: '2026-12-15T00:00:00.000Z',
    });
    budget.expenses.push({
      id: 'e-fixed',
      periodMonth: '2026-12',
      categoryId: 'vivienda',
      amount: 12000,
      currency: 'DOP',
      date: '2026-12-05',
      isFixed: true,
      note: 'Alquiler',
      createdAt: '2026-12-05T00:00:00.000Z',
    });
    return budget;
  };

  it('still offers cloning after a stray expense was logged in the new month', () => {
    const budget = buildBudget();
    budget.expenses.push({
      id: 'e-stray',
      periodMonth: '2027-01',
      categoryId: 'alimentacion',
      amount: 250,
      currency: 'DOP',
      date: '2027-01-02',
      createdAt: '2027-01-02T00:00:00.000Z',
    });
    expect(canCloneFromMonth('2026-12', '2027-01', budget)).toBe(true);
  });

  it('never duplicates entries that were already cloned', () => {
    const budget = buildBudget();
    let n = 0;
    const first = buildClonedMonthEntries('2026-12', '2027-01', budget, () => `c${++n}`);
    expect(first.incomes).toHaveLength(1);
    expect(first.expenses).toHaveLength(1);

    budget.incomes.push(...first.incomes);
    budget.expenses.push(...first.expenses);

    const second = buildClonedMonthEntries('2026-12', '2027-01', budget, () => `c${++n}`);
    expect(second.incomes).toHaveLength(0);
    expect(second.expenses).toHaveLength(0);
    expect(canCloneFromMonth('2026-12', '2027-01', budget)).toBe(false);
  });
});

describe('CSV safety', () => {
  it('neutralizes spreadsheet formulas in free text', () => {
    expect(sanitizeCsvText('-500 prestado')).toBe("'-500 prestado");
    expect(sanitizeCsvText('=HYPERLINK("x")')).toBe("'=HYPERLINK(\"x\")");
    expect(sanitizeCsvText('Quincena')).toBe('Quincena');
  });

  it('skips orphan goal rows and marks money flow direction', () => {
    const budget = createEmptyBudgetData();
    const csv = buildBudgetCsv(
      budget,
      [goal],
      [tx('ok', 'withdrawal', 100, '2026-12'), { ...tx('orphan', 'deposit', 50, '2026-12'), goalId: 'ghost' }],
    );
    expect(csv).toContain('Retiro desde Meta,Entrada,Emergencia');
    expect(csv).not.toContain('Meta eliminada');
    expect(csv.split('\n')).toHaveLength(2);
  });

  it('exports and sanitizes specific expense concept alongside envelope and note', () => {
    const budget = createEmptyBudgetData();
    budget.expenses.push({
      id: 'e-snickers',
      periodMonth: '2026-12',
      categoryId: 'alimentacion',
      concept: '=Snickers',
      amount: 50,
      currency: 'DOP',
      date: '2026-12-17',
      note: 'Antojo en la tarde',
      createdAt: '2026-12-17T15:00:00.000Z',
    });
    const csv = buildBudgetCsv(budget, [], []);
    expect(csv).toContain("Comida,'=Snickers,DOP,50.00,No,Antojo en la tarde");
  });
});

describe('dashboard snapshot & recent concepts', () => {
  it('includes archived categories with spending so slices always sum to totalExpenses', () => {
    const budget = createEmptyBudgetData();
    budget.categories = budget.categories.map((c) =>
      c.id === 'ocio' ? { ...c, isArchived: true } : c,
    );
    budget.expenses.push(
      {
        id: 'e1',
        periodMonth: '2026-12',
        categoryId: 'alimentacion',
        concept: 'Snickers',
        amount: 50,
        currency: 'DOP',
        date: '2026-12-17',
        createdAt: '2026-12-17T10:00:00.000Z',
      },
      {
        id: 'e2',
        periodMonth: '2026-12',
        categoryId: 'ocio',
        concept: 'Cine',
        amount: 450,
        currency: 'DOP',
        date: '2026-12-17',
        createdAt: '2026-12-17T12:00:00.000Z',
      },
    );

    const snap = calculateDashboardSnapshot('2026-12', 'DOP', budget, [], []);
    const slicesSum = snap.expenseSlices.reduce((acc, s) => acc + s.spentAmount, 0);
    expect(slicesSum).toBe(snap.summary.totalExpenses);
    expect(snap.expenseSlices.some((s) => s.category.id === 'ocio')).toBe(true);
  });

  it('deduplicates recent concepts case-insensitively newest first', () => {
    const budget = createEmptyBudgetData();
    budget.expenses.push(
      {
        id: '1',
        periodMonth: '2026-12',
        categoryId: 'alimentacion',
        concept: 'Snickers',
        amount: 50,
        currency: 'DOP',
        date: '2026-12-15',
        createdAt: '2026-12-15T10:00:00.000Z',
      },
      {
        id: '2',
        periodMonth: '2026-12',
        categoryId: 'alimentacion',
        concept: 'Café',
        amount: 120,
        currency: 'DOP',
        date: '2026-12-16',
        createdAt: '2026-12-16T10:00:00.000Z',
      },
      {
        id: '3',
        periodMonth: '2026-12',
        categoryId: 'alimentacion',
        concept: 'snickers',
        amount: 50,
        currency: 'DOP',
        date: '2026-12-17',
        createdAt: '2026-12-17T10:00:00.000Z',
      },
    );

    expect(getRecentConceptsForCategory(budget.expenses, 'alimentacion')).toEqual([
      'snickers',
      'Café',
    ]);
  });
});
