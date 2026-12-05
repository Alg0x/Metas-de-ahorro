import { describe, expect, it } from 'vitest';
import {
  calculateDashboardTotals,
  calculateGoalBalance,
  calculateGoalProgress,
  calculateSavingPace,
  deriveGoalStatusAfterBalance,
  formatMoney,
  validateAmountInput,
  validateTransaction,
} from '../calculations';
import { buildTransactionsCsv } from '../exportCsv';
import type { SavingsGoal, SavingsTransaction } from '../../types/savings';

const sampleGoal: SavingsGoal = {
  id: 'goal-1',
  name: 'Carro',
  targetAmount: 10000,
  currency: 'DOP',
  deadline: '2026-12-27',
  category: 'vehiculo',
  color: 'sky',
  status: 'active',
  createdAt: '2026-11-27T00:00:00.000Z',
};

const makeTx = (
  id: string,
  goalId: string,
  type: 'deposit' | 'withdrawal',
  amount: number,
  date = '2026-11-27',
): SavingsTransaction => ({
  id,
  goalId,
  type,
  amount,
  date,
  createdAt: '2026-11-27T12:00:00.000Z',
});

describe('calculations', () => {
  it('computes goal balance from deposits minus withdrawals and handles floating point precision', () => {
    const txs = [
      makeTx('1', 'goal-1', 'deposit', 0.1),
      makeTx('2', 'goal-1', 'deposit', 0.2),
      makeTx('3', 'goal-1', 'deposit', 1000),
      makeTx('4', 'goal-1', 'withdrawal', 250.3),
      makeTx('5', 'other-goal', 'deposit', 9999),
    ];

    expect(calculateGoalBalance('goal-1', txs)).toBe(750);
    expect(calculateGoalBalance('empty-goal', [])).toBe(0);
  });

  it('computes progress at 0%, partial, exact 100%, and over-100% clamped bar', () => {
    expect(calculateGoalProgress(sampleGoal, [])).toEqual({
      savedAmount: 0,
      remainingAmount: 10000,
      barPercentage: 0,
      rawPercentage: 0,
      isReached: false,
    });

    expect(
      calculateGoalProgress(sampleGoal, [makeTx('1', 'goal-1', 'deposit', 2500)]),
    ).toEqual({
      savedAmount: 2500,
      remainingAmount: 7500,
      barPercentage: 25,
      rawPercentage: 25,
      isReached: false,
    });

    expect(
      calculateGoalProgress(sampleGoal, [makeTx('1', 'goal-1', 'deposit', 12000)]),
    ).toEqual({
      savedAmount: 12000,
      remainingAmount: 0,
      barPercentage: 100,
      rawPercentage: 120,
      isReached: true,
    });
  });

  it('computes saving pace for future deadline, overdue deadline, and returns null when reached or missing deadline', () => {
    const ref = new Date(2026, 10, 27); // 2026-11-27 (30 days before 2026-12-27)
    expect(calculateSavingPace(6000, '2026-12-27', ref)).toEqual({
      daysLeft: 30,
      isOverdue: false,
      perDay: 200,
      perWeek: 1400,
      perBiweekly: 3000,
      perMonth: 6000,
    });

    expect(calculateSavingPace(5000, '2026-11-20', ref)).toEqual({
      daysLeft: -7,
      isOverdue: true,
      perDay: 5000,
      perWeek: 5000,
      perBiweekly: 5000,
      perMonth: 5000,
    });

    expect(calculateSavingPace(0, '2026-12-27', ref)).toBeNull();
    expect(calculateSavingPace(5000, undefined, ref)).toBeNull();
  });

  it('validates amount strings and blocks withdrawals larger than balance', () => {
    expect(validateAmountInput('1,500.50')).toEqual({ ok: true, value: 1500.5 });
    expect(validateAmountInput('250,75')).toEqual({ ok: true, value: 250.75 });
    expect(validateAmountInput('0')).toEqual({
      ok: false,
      error: 'El monto debe ser mayor que cero.',
    });
    expect(validateAmountInput('abc')).toEqual({
      ok: false,
      error: 'Ingresa un monto numérico válido.',
    });

    expect(validateTransaction('deposit', 500, 0)).toEqual({ ok: true });
    expect(validateTransaction('withdrawal', 500, 500)).toEqual({ ok: true });
    expect(validateTransaction('withdrawal', 501, 500).ok).toBe(false);
  });

  it('groups dashboard totals by currency and excludes archived goals', () => {
    const usdGoal: SavingsGoal = {
      ...sampleGoal,
      id: 'goal-usd',
      currency: 'USD',
      targetAmount: 1000,
      status: 'completed',
    };
    const archivedGoal: SavingsGoal = {
      ...sampleGoal,
      id: 'goal-arch',
      status: 'archived',
    };
    const txs = [
      makeTx('1', 'goal-1', 'deposit', 4000),
      makeTx('2', 'goal-usd', 'deposit', 1000),
      makeTx('3', 'goal-arch', 'deposit', 9000),
    ];

    const totals = calculateDashboardTotals([sampleGoal, usdGoal, archivedGoal], txs);
    expect(totals.counts).toEqual({ active: 1, completed: 1, archived: 1 });
    expect(totals.byCurrency.DOP).toEqual({
      currency: 'DOP',
      goalCount: 1,
      totalSaved: 4000,
      totalTarget: 10000,
      totalRemaining: 6000,
      percentage: 40,
    });
    expect(totals.byCurrency.USD).toEqual({
      currency: 'USD',
      goalCount: 1,
      totalSaved: 1000,
      totalTarget: 1000,
      totalRemaining: 0,
      percentage: 100,
    });
  });

  it('derives goal status and formats currency cleanly', () => {
    expect(deriveGoalStatusAfterBalance('active', 10000, 10000)).toBe('completed');
    expect(deriveGoalStatusAfterBalance('completed', 8000, 10000)).toBe('active');
    expect(deriveGoalStatusAfterBalance('archived', 10000, 10000)).toBe('archived');
    expect(formatMoney(15000, 'DOP')).toBe('RD$ 15,000');
    expect(formatMoney(125.5, 'USD')).toBe('US$ 125.50');
  });

  it('builds CSV with UTF-8 BOM and properly escaped fields', () => {
    const csv = buildTransactionsCsv(
      [{ ...sampleGoal, name: 'Carro "Corolla", 2020' }],
      [
        {
          ...makeTx('1', 'goal-1', 'deposit', 5000, '2026-11-27'),
          budgetPeriodMonth: '2026-11',
          note: 'Quincena, extra',
        },
      ],
    );
    expect(csv.startsWith('\uFEFFFecha,Meta,Moneda,Tipo,Monto,MesPresupuesto,Nota\n')).toBe(
      true,
    );
    expect(csv).toContain(
      '"Carro ""Corolla"", 2020",DOP,Abono,5000.00,2026-11,"Quincena, extra"',
    );
  });
});
