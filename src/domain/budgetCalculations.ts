import type {
  BudgetData,
  BudgetPeriod,
  CategoryBudgetLimit,
  ExpenseCategory,
  ExpenseEntry,
  IncomeSource,
  YearMonth,
} from '../types/budget';
import type { Currency, SavingsGoal, SavingsTransaction } from '../types/savings';
import { roundCurrency } from './calculations';

export type EnvelopeHealth = 'unbudgeted' | 'safe' | 'warning' | 'exceeded';

export interface CategorySpendingItem {
  category: ExpenseCategory;
  spentAmount: number;
  limitAmount: number | null;
  remainingLimit: number | null;
  barPercentage: number;
  rawPercentage: number | null;
  health: EnvelopeHealth;
}

export interface PeriodCurrencySummary {
  month: YearMonth;
  currency: Currency;
  totalIncome: number;
  fixedIncome: number;
  extraIncome: number;
  totalExpenses: number;
  fixedExpenses: number;
  variableExpenses: number;
  /** Net money sent to goals this month (deposits minus withdrawals, never below 0). */
  assignedToGoals: number;
  /** Net money returned from goals into this month's cash (withdrawals minus deposits, never below 0). */
  withdrawnFromGoals: number;
  availableAmount: number;
  totalBudgetedLimits: number;
  spentSharePct: number;
  goalsSharePct: number;
  freeSharePct: number;
  categories: CategorySpendingItem[];
}

export const YEAR_MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Return local 'YYYY-MM' string for a Date (defaults to today). */
export function getCurrentYearMonth(date: Date = new Date()): YearMonth {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/** Add or subtract months from a 'YYYY-MM' string cleanly. */
export function shiftYearMonth(ym: YearMonth, deltaMonths: number): YearMonth {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return getCurrentYearMonth();
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1 + deltaMonths;
  const d = new Date(year, monthIndex, 1);
  return getCurrentYearMonth(d);
}

/** Format 'YYYY-MM' into capitalized Spanish label (e.g., "Diciembre 2026"). */
export function formatYearMonthLabel(ym: YearMonth): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  const raw = new Intl.DateTimeFormat('es-DO', {
    month: 'long',
    year: 'numeric',
  }).format(d);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/** Derive 'YYYY-MM' period strictly from a 'YYYY-MM-DD' date string. */
export function deriveYearMonthFromDate(
  dateStr: string,
  fallback: YearMonth = getCurrentYearMonth(),
): YearMonth {
  const candidate = dateStr.slice(0, 7);
  return YEAR_MONTH_REGEX.test(candidate) ? candidate : fallback;
}

/** Compute complete cash-flow and category envelope breakdown for one (month, currency). */
export function calculatePeriodSummary(
  month: YearMonth,
  currency: Currency,
  budget: BudgetData,
  goals: readonly SavingsGoal[],
  transactions: readonly SavingsTransaction[],
): PeriodCurrencySummary {
  let fixedIncome = 0;
  let extraIncome = 0;
  for (const inc of budget.incomes) {
    if (inc.periodMonth !== month || inc.currency !== currency) continue;
    if (inc.isFixed) {
      fixedIncome += inc.amount;
    } else {
      extraIncome += inc.amount;
    }
  }
  fixedIncome = roundCurrency(fixedIncome);
  extraIncome = roundCurrency(extraIncome);
  const totalIncome = roundCurrency(fixedIncome + extraIncome);

  let fixedExpenses = 0;
  let variableExpenses = 0;
  const spentByCategory = new Map<string, number>();

  for (const exp of budget.expenses) {
    if (exp.periodMonth !== month || exp.currency !== currency) continue;
    if (exp.isFixed) {
      fixedExpenses += exp.amount;
    } else {
      variableExpenses += exp.amount;
    }
    spentByCategory.set(
      exp.categoryId,
      roundCurrency((spentByCategory.get(exp.categoryId) ?? 0) + exp.amount),
    );
  }
  fixedExpenses = roundCurrency(fixedExpenses);
  variableExpenses = roundCurrency(variableExpenses);
  const totalExpenses = roundCurrency(fixedExpenses + variableExpenses);

  const goalCurrencyById = new Map<string, Currency>();
  for (const g of goals) {
    goalCurrencyById.set(g.id, g.currency);
  }

  let netAssigned = 0;
  for (const tx of transactions) {
    if (tx.budgetPeriodMonth !== month) continue;
    if (goalCurrencyById.get(tx.goalId) !== currency) continue;
    netAssigned += tx.type === 'deposit' ? tx.amount : -tx.amount;
  }
  netAssigned = roundCurrency(netAssigned);
  const assignedToGoals = roundCurrency(Math.max(0, netAssigned));
  const withdrawnFromGoals = roundCurrency(Math.max(0, -netAssigned));
  // Invariant: totalIncome + withdrawnFromGoals - totalExpenses - assignedToGoals = availableAmount
  const availableAmount = roundCurrency(totalIncome - totalExpenses - netAssigned);

  // Segmented bar: relative to all money that entered the month vs. all money that left it.
  const inflow = roundCurrency(totalIncome + withdrawnFromGoals);
  const outflow = roundCurrency(totalExpenses + assignedToGoals);
  const denominator = Math.max(inflow, outflow);
  const spentSharePct =
    denominator > 0 ? Math.min(100, Math.round((totalExpenses / denominator) * 1000) / 10) : 0;
  const goalsSharePct =
    denominator > 0
      ? Math.max(
          0,
          Math.min(
            roundCurrency(100 - spentSharePct),
            Math.round((assignedToGoals / denominator) * 1000) / 10,
          ),
        )
      : 0;
  const freeSharePct =
    availableAmount > 0 && denominator > 0
      ? Math.max(0, roundCurrency(100 - spentSharePct - goalsSharePct))
      : 0;

  const periodObj = budget.periods.find((p) => p.month === month);
  const limitByCategory = new Map<string, number>();
  let totalBudgetedLimits = 0;
  if (periodObj) {
    for (const lim of periodObj.limits) {
      if (lim.currency !== currency || lim.limitAmount <= 0) continue;
      limitByCategory.set(lim.categoryId, roundCurrency(lim.limitAmount));
      totalBudgetedLimits = roundCurrency(totalBudgetedLimits + lim.limitAmount);
    }
  }

  const activeCategories = budget.categories.filter((c) => !c.isArchived);
  const categories: CategorySpendingItem[] = activeCategories.map((category) => {
    const spentAmount = spentByCategory.get(category.id) ?? 0;
    const limitAmount = limitByCategory.get(category.id) ?? null;

    if (limitAmount === null || limitAmount <= 0) {
      return {
        category,
        spentAmount,
        limitAmount: null,
        remainingLimit: null,
        barPercentage: 0,
        rawPercentage: null,
        health: 'unbudgeted',
      };
    }

    const remainingLimit = roundCurrency(limitAmount - spentAmount);
    const rawPercentage = Math.round((spentAmount / limitAmount) * 1000) / 10;
    const barPercentage = Math.max(0, Math.min(100, rawPercentage));

    let health: EnvelopeHealth = 'safe';
    if (spentAmount > limitAmount) {
      health = 'exceeded';
    } else if (rawPercentage >= 80) {
      health = 'warning';
    }

    return {
      category,
      spentAmount,
      limitAmount,
      remainingLimit,
      barPercentage,
      rawPercentage,
      health,
    };
  });

  categories.sort((a, b) => {
    const aActive = a.spentAmount > 0 || a.limitAmount !== null ? 1 : 0;
    const bActive = b.spentAmount > 0 || b.limitAmount !== null ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    return b.spentAmount - a.spentAmount;
  });

  return {
    month,
    currency,
    totalIncome,
    fixedIncome,
    extraIncome,
    totalExpenses,
    fixedExpenses,
    variableExpenses,
    assignedToGoals,
    withdrawnFromGoals,
    availableAmount,
    totalBudgetedLimits,
    spentSharePct,
    goalsSharePct,
    freeSharePct,
    categories,
  };
}

/**
 * Pure helper returning the fixed incomes, fixed expenses and category limits of `fromMonth`
 * that are NOT yet present in `toMonth`. Safe to call repeatedly (never duplicates).
 */
export function buildClonedMonthEntries(
  fromMonth: YearMonth,
  toMonth: YearMonth,
  budget: BudgetData,
  idFactory: () => string,
  nowIso: string = new Date().toISOString(),
): {
  period: BudgetPeriod | null;
  addedLimits: number;
  incomes: IncomeSource[];
  expenses: ExpenseEntry[];
} {
  if (fromMonth === toMonth) {
    return { period: null, addedLimits: 0, incomes: [], expenses: [] };
  }

  const defaultDate = `${toMonth}-01`;

  const existingIncomeKeys = new Set(
    budget.incomes
      .filter((i) => i.periodMonth === toMonth && i.isFixed)
      .map((i) => `${i.name.toLowerCase()}|${i.currency}`),
  );
  const incomes: IncomeSource[] = budget.incomes
    .filter(
      (i) =>
        i.periodMonth === fromMonth &&
        i.isFixed &&
        !existingIncomeKeys.has(`${i.name.toLowerCase()}|${i.currency}`),
    )
    .map((i) => ({
      ...i,
      id: idFactory(),
      periodMonth: toMonth,
      date: defaultDate,
      createdAt: nowIso,
    }));

  const existingExpenseKeys = new Set(
    budget.expenses
      .filter((e) => e.periodMonth === toMonth && e.isFixed)
      .map((e) => `${e.categoryId}|${e.currency}|${(e.note ?? '').toLowerCase()}`),
  );
  const expenses: ExpenseEntry[] = budget.expenses
    .filter(
      (e) =>
        e.periodMonth === fromMonth &&
        e.isFixed &&
        !existingExpenseKeys.has(
          `${e.categoryId}|${e.currency}|${(e.note ?? '').toLowerCase()}`,
        ),
    )
    .map((e) => ({
      ...e,
      id: idFactory(),
      periodMonth: toMonth,
      date: defaultDate,
      createdAt: nowIso,
    }));

  const sourcePeriod = budget.periods.find((p) => p.month === fromMonth);
  const targetPeriod = budget.periods.find((p) => p.month === toMonth);
  const existingLimitKeys = new Set(
    (targetPeriod?.limits ?? []).map((l) => `${l.categoryId}|${l.currency}`),
  );
  const missingLimits: CategoryBudgetLimit[] = (sourcePeriod?.limits ?? [])
    .filter((l) => !existingLimitKeys.has(`${l.categoryId}|${l.currency}`))
    .map((l) => ({ ...l }));

  const period: BudgetPeriod | null =
    missingLimits.length > 0
      ? {
          month: toMonth,
          limits: [...(targetPeriod?.limits ?? []), ...missingLimits],
          createdAt: targetPeriod?.createdAt ?? nowIso,
        }
      : null;

  return { period, addedLimits: missingLimits.length, incomes, expenses };
}

/** True when `fromMonth` has fixed items or limits that `toMonth` is still missing. */
export function canCloneFromMonth(
  fromMonth: YearMonth,
  toMonth: YearMonth,
  budget: BudgetData,
): boolean {
  const cloned = buildClonedMonthEntries(fromMonth, toMonth, budget, () => 'probe');
  return cloned.incomes.length + cloned.expenses.length + cloned.addedLimits > 0;
}
