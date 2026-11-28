import type {
  Currency,
  GoalStatus,
  SavingsGoal,
  SavingsTransaction,
  TransactionType,
} from '../types/savings';

export interface GoalProgress {
  savedAmount: number;
  remainingAmount: number;
  barPercentage: number;
  rawPercentage: number;
  isReached: boolean;
}

export interface SavingPace {
  daysLeft: number;
  isOverdue: boolean;
  perDay: number;
  perWeek: number;
  perBiweekly: number;
  perMonth: number;
}

export interface CurrencySummary {
  currency: Currency;
  goalCount: number;
  totalSaved: number;
  totalTarget: number;
  totalRemaining: number;
  percentage: number;
}

export interface DashboardTotals {
  counts: {
    active: number;
    completed: number;
    archived: number;
  };
  byCurrency: Record<Currency, CurrencySummary>;
}

/** Round monetary values consistently to 2 decimal places. */
export function roundCurrency(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Format an amount with explicit Dominican Peso (RD$) or US Dollar (US$) prefix. */
export function formatMoney(amount: number, currency: Currency): string {
  const rounded = roundCurrency(amount);
  const hasDecimals = !Number.isInteger(rounded);
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rounded);
  const prefix = currency === 'DOP' ? 'RD$' : 'US$';
  return `${prefix} ${formattedNumber}`;
}

/** Return today's local calendar date formatted as YYYY-MM-DD. */
export function getTodayDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Format a YYYY-MM-DD calendar date into readable Spanish (e.g., "27 nov 2026"). */
export function formatShortDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return new Intl.DateTimeFormat('es-DO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** Compute the current balance of a goal strictly from its ledger transactions. */
export function calculateGoalBalance(
  goalId: string,
  transactions: readonly SavingsTransaction[],
): number {
  let balance = 0;
  for (const tx of transactions) {
    if (tx.goalId !== goalId) continue;
    balance += tx.type === 'deposit' ? tx.amount : -tx.amount;
  }
  return roundCurrency(balance);
}

/** Compute saved balance, remaining shortfall, and clamped progress bar percentage. */
export function calculateGoalProgress(
  goal: SavingsGoal,
  transactions: readonly SavingsTransaction[],
): GoalProgress {
  const savedAmount = calculateGoalBalance(goal.id, transactions);
  const remainingAmount = roundCurrency(Math.max(0, goal.targetAmount - savedAmount));
  const rawPercentage =
    goal.targetAmount > 0
      ? Math.round((savedAmount / goal.targetAmount) * 1000) / 10
      : 0;
  const barPercentage = Math.max(0, Math.min(100, rawPercentage));
  const isReached = goal.targetAmount > 0 && savedAmount >= goal.targetAmount;

  return {
    savedAmount,
    remainingAmount,
    barPercentage,
    rawPercentage,
    isReached,
  };
}

/** Compute required saving cadence toward a deadline based on remaining amount. */
export function calculateSavingPace(
  remainingAmount: number,
  deadline?: string,
  referenceDate: Date = new Date(),
): SavingPace | null {
  if (!deadline || remainingAmount <= 0) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline);
  if (!match) return null;

  const deadlineUtcMs = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  const todayUtcMs = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const daysLeft = Math.round((deadlineUtcMs - todayUtcMs) / 86_400_000);

  if (daysLeft <= 0) {
    return {
      daysLeft,
      isOverdue: true,
      perDay: roundCurrency(remainingAmount),
      perWeek: roundCurrency(remainingAmount),
      perBiweekly: roundCurrency(remainingAmount),
      perMonth: roundCurrency(remainingAmount),
    };
  }

  return {
    daysLeft,
    isOverdue: false,
    perDay: roundCurrency(remainingAmount / daysLeft),
    perWeek:
      daysLeft <= 7
        ? roundCurrency(remainingAmount)
        : roundCurrency(remainingAmount / (daysLeft / 7)),
    perBiweekly:
      daysLeft <= 15
        ? roundCurrency(remainingAmount)
        : roundCurrency(remainingAmount / (daysLeft / 15)),
    perMonth:
      daysLeft <= 30
        ? roundCurrency(remainingAmount)
        : roundCurrency(remainingAmount / (daysLeft / 30)),
  };
}

/** Aggregate dashboard counts and per-currency totals (excluding archived goals). */
export function calculateDashboardTotals(
  goals: readonly SavingsGoal[],
  transactions: readonly SavingsTransaction[],
): DashboardTotals {
  const counts = { active: 0, completed: 0, archived: 0 };
  const accumulators: Record<Currency, { count: number; saved: number; target: number }> = {
    DOP: { count: 0, saved: 0, target: 0 },
    USD: { count: 0, saved: 0, target: 0 },
  };

  for (const goal of goals) {
    counts[goal.status] += 1;
    if (goal.status === 'archived') continue;

    const saved = calculateGoalBalance(goal.id, transactions);
    const bucket = accumulators[goal.currency];
    bucket.count += 1;
    bucket.saved = roundCurrency(bucket.saved + saved);
    bucket.target = roundCurrency(bucket.target + goal.targetAmount);
  }

  const buildSummary = (currency: Currency): CurrencySummary => {
    const { count, saved, target } = accumulators[currency];
    const remaining = roundCurrency(Math.max(0, target - saved));
    const percentage =
      target > 0 ? Math.min(100, Math.round((saved / target) * 1000) / 10) : 0;
    return {
      currency,
      goalCount: count,
      totalSaved: saved,
      totalTarget: target,
      totalRemaining: remaining,
      percentage,
    };
  };

  return {
    counts,
    byCurrency: {
      DOP: buildSummary('DOP'),
      USD: buildSummary('USD'),
    },
  };
}

/** Parse user-entered numeric string (allowing spaces or thousands commas). */
export function validateAmountInput(
  raw: string,
): { ok: true; value: number } | { ok: false; error: string } {
  const compact = raw.trim().replace(/\s+/g, '');
  if (!compact) {
    return { ok: false, error: 'Ingresa un monto.' };
  }

  let normalized = compact;
  if (compact.includes(',') && compact.includes('.')) {
    normalized = compact.replace(/,/g, '');
  } else if (/^\d+,\d{1,2}$/.test(compact)) {
    normalized = compact.replace(',', '.');
  } else {
    normalized = compact.replace(/,/g, '');
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return { ok: false, error: 'Ingresa un monto numérico válido.' };
  }

  const parsed = roundCurrency(Number(normalized));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { ok: false, error: 'El monto debe ser mayor que cero.' };
  }

  return { ok: true, value: parsed };
}

/** Validate a deposit or withdrawal against positive bounds and available balance. */
export function validateTransaction(
  type: TransactionType,
  amount: number,
  currentBalance: number,
): { ok: true } | { ok: false; error: string } {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'El monto debe ser mayor que cero.' };
  }

  if (type === 'withdrawal' && roundCurrency(amount) > roundCurrency(currentBalance)) {
    return {
      ok: false,
      error: 'No puedes retirar más de lo que llevas ahorrado en esta meta.',
    };
  }

  return { ok: true };
}

/** Keep archived status sticky; otherwise auto-toggle completed vs active from balance. */
export function deriveGoalStatusAfterBalance(
  currentStatus: GoalStatus,
  savedAmount: number,
  targetAmount: number,
): GoalStatus {
  if (currentStatus === 'archived') return 'archived';
  return roundCurrency(savedAmount) >= roundCurrency(targetAmount) && targetAmount > 0
    ? 'completed'
    : 'active';
}
