import { useCallback, useMemo, useRef, useState } from 'react';
import {
  buildClonedMonthEntries,
  deriveYearMonthFromDate,
} from '../domain/budgetCalculations';
import {
  calculateGoalBalance,
  deriveGoalStatusAfterBalance,
  roundCurrency,
  validateTransaction,
} from '../domain/calculations';
import {
  LocalStorageRepository,
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
} from '../storage/localStorageRepository';
import type { BackupParseResult, SavingsRepository } from '../storage/repository';
import type {
  BudgetCategoryIcon,
  BudgetPeriod,
  ExpenseCategory,
  ExpenseEntry,
  IncomeSource,
  YearMonth,
} from '../types/budget';
import type {
  AppBackupV2,
  AppStateV2,
  Currency,
  GoalCategory,
  GoalColor,
  GoalStatus,
  SavingsGoal,
  SavingsTransaction,
  TransactionType,
} from '../types/savings';

export interface GoalInput {
  name: string;
  targetAmount: number;
  currency: Currency;
  deadline?: string;
  category: GoalCategory;
  color: GoalColor;
  notes?: string;
}

export interface TransactionInput {
  goalId: string;
  type: TransactionType;
  amount: number;
  note?: string;
  date: string;
  budgetPeriodMonth?: YearMonth;
}

export interface IncomeInput {
  name: string;
  amount: number;
  currency: Currency;
  date: string;
  periodMonth?: YearMonth;
  isFixed?: boolean;
  note?: string;
}

export interface ExpenseInput {
  categoryId: string;
  concept?: string;
  amount: number;
  currency: Currency;
  date: string;
  periodMonth?: YearMonth;
  isFixed?: boolean;
  note?: string;
}

export interface ExpenseCategoryInput {
  name: string;
  icon: BudgetCategoryIcon;
  color: GoalColor;
  note?: string;
}

export interface CategoryLimitContext {
  month: YearMonth;
  currency: Currency;
  limitAmount: number | null;
}

export type AddTransactionResult =
  | { ok: true; newStatus: GoalStatus; txId: string }
  | { ok: false; error: string };

export type SimpleResult = { ok: true } | { ok: false; error: string };

function upsertPeriodLimit(
  periods: readonly BudgetPeriod[],
  month: YearMonth,
  categoryId: string,
  currency: Currency,
  limitAmount: number | null,
): BudgetPeriod[] {
  const existingPeriod = periods.find((p) => p.month === month);
  const filteredLimits = (existingPeriod?.limits ?? []).filter(
    (l) => !(l.categoryId === categoryId && l.currency === currency),
  );
  const nextLimits =
    limitAmount !== null && limitAmount > 0
      ? [...filteredLimits, { categoryId, currency, limitAmount: roundCurrency(limitAmount) }]
      : filteredLimits;

  return existingPeriod
    ? periods.map((p) => (p.month === month ? { ...p, limits: nextLimits } : p))
    : nextLimits.length > 0
      ? [...periods, { month, limits: nextLimits, createdAt: new Date().toISOString() }]
      : [...periods];
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Central app store. All actions read the authoritative `stateRef` synchronously, compute the next
 * immutable state as a pure value, then commit it (state + persistence) in one step. This keeps
 * return values deterministic under React 19 batching/StrictMode and removes impure updaters.
 */
export function useSavingsStore(customRepository?: SavingsRepository) {
  const repository = useMemo<SavingsRepository>(
    () =>
      customRepository ??
      new LocalStorageRepository(window.localStorage, STORAGE_KEY_V2, STORAGE_KEY_V1),
    [customRepository],
  );

  const [data, setData] = useState<AppStateV2>(() => repository.loadAll());
  const [loadNotice] = useState<string | null>(() => repository.consumeLoadNotice());
  const [saveFailed, setSaveFailed] = useState(false);
  const stateRef = useRef<AppStateV2>(data);

  const commit = useCallback(
    (next: AppStateV2): void => {
      stateRef.current = next;
      setData(next);
      setSaveFailed(!repository.saveAll(next));
    },
    [repository],
  );

  // ---------------- Goals ---------------- //

  const createGoal = useCallback(
    (input: GoalInput): SavingsGoal => {
      const prev = stateRef.current;
      const newGoal: SavingsGoal = {
        id: generateId(),
        name: input.name.trim(),
        targetAmount: roundCurrency(input.targetAmount),
        currency: input.currency,
        deadline: input.deadline?.trim() || undefined,
        category: input.category,
        color: input.color,
        notes: input.notes?.trim() || undefined,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      commit({ ...prev, goals: [newGoal, ...prev.goals] });
      return newGoal;
    },
    [commit],
  );

  const updateGoal = useCallback(
    (goalId: string, patch: GoalInput): void => {
      const prev = stateRef.current;
      const target = roundCurrency(patch.targetAmount);
      commit({
        ...prev,
        goals: prev.goals.map((goal) => {
          if (goal.id !== goalId) return goal;
          const hasMovements = prev.transactions.some((tx) => tx.goalId === goal.id);
          const safeCurrency = hasMovements ? goal.currency : patch.currency;
          const balance = calculateGoalBalance(goal.id, prev.transactions);
          return {
            ...goal,
            name: patch.name.trim(),
            targetAmount: target,
            currency: safeCurrency,
            deadline: patch.deadline?.trim() || undefined,
            category: patch.category,
            color: patch.color,
            notes: patch.notes?.trim() || undefined,
            status: deriveGoalStatusAfterBalance(goal.status, balance, target),
          };
        }),
      });
    },
    [commit],
  );

  const setGoalArchived = useCallback(
    (goalId: string, archived: boolean): void => {
      const prev = stateRef.current;
      commit({
        ...prev,
        goals: prev.goals.map((goal) => {
          if (goal.id !== goalId) return goal;
          if (archived) return { ...goal, status: 'archived' };
          const balance = calculateGoalBalance(goal.id, prev.transactions);
          return {
            ...goal,
            status: deriveGoalStatusAfterBalance('active', balance, goal.targetAmount),
          };
        }),
      });
    },
    [commit],
  );

  const deleteGoal = useCallback(
    (goalId: string): void => {
      const prev = stateRef.current;
      commit({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
        transactions: prev.transactions.filter((tx) => tx.goalId !== goalId),
      });
    },
    [commit],
  );

  // ---------------- Goal transactions ---------------- //

  const addTransaction = useCallback(
    (input: TransactionInput): AddTransactionResult => {
      const prev = stateRef.current;
      const targetGoal = prev.goals.find((g) => g.id === input.goalId);
      if (!targetGoal) {
        return { ok: false, error: 'No se encontró la meta seleccionada.' };
      }

      const amount = roundCurrency(input.amount);
      const currentBalance = calculateGoalBalance(targetGoal.id, prev.transactions);
      const validation = validateTransaction(input.type, amount, currentBalance);
      if (!validation.ok) return validation;

      const txId = generateId();
      const newTx: SavingsTransaction = {
        id: txId,
        goalId: targetGoal.id,
        type: input.type,
        amount,
        note: input.note?.trim() || undefined,
        date: input.date,
        createdAt: new Date().toISOString(),
        budgetPeriodMonth: input.budgetPeriodMonth,
      };

      const nextTransactions = [newTx, ...prev.transactions];
      const nextBalance = calculateGoalBalance(targetGoal.id, nextTransactions);
      const nextStatus = deriveGoalStatusAfterBalance(
        targetGoal.status,
        nextBalance,
        targetGoal.targetAmount,
      );

      commit({
        ...prev,
        goals: prev.goals.map((g) => (g.id === targetGoal.id ? { ...g, status: nextStatus } : g)),
        transactions: nextTransactions,
      });
      return { ok: true, newStatus: nextStatus, txId };
    },
    [commit],
  );

  const updateTransaction = useCallback(
    (transactionId: string, input: TransactionInput): AddTransactionResult => {
      const prev = stateRef.current;
      const existingTx = prev.transactions.find((tx) => tx.id === transactionId);
      if (!existingTx) {
        return { ok: false, error: 'No se encontró el movimiento a editar.' };
      }

      const targetGoal = prev.goals.find((g) => g.id === input.goalId);
      if (!targetGoal) {
        return { ok: false, error: 'No se encontró la meta seleccionada.' };
      }

      const amount = roundCurrency(input.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { ok: false, error: 'Ingresa un monto válido mayor que cero.' };
      }

      const updatedTx: SavingsTransaction = {
        ...existingTx,
        goalId: targetGoal.id,
        type: input.type,
        amount,
        note: input.note?.trim() || undefined,
        date: input.date,
        budgetPeriodMonth: input.budgetPeriodMonth,
      };

      const nextTransactions = prev.transactions.map((tx) =>
        tx.id === transactionId ? updatedTx : tx,
      );

      // Verify neither the original nor the target goal falls into negative balance.
      const affectedGoalIds = new Set<string>([existingTx.goalId, targetGoal.id]);
      for (const gid of affectedGoalIds) {
        if (calculateGoalBalance(gid, nextTransactions) < 0) {
          return {
            ok: false,
            error:
              'Ese cambio dejaría la meta con saldo negativo. Ajusta primero los retiros posteriores.',
          };
        }
      }

      let nextStatus: GoalStatus = targetGoal.status;
      const nextGoals = prev.goals.map((g) => {
        if (!affectedGoalIds.has(g.id)) return g;
        const balance = calculateGoalBalance(g.id, nextTransactions);
        const derived = deriveGoalStatusAfterBalance(g.status, balance, g.targetAmount);
        if (g.id === targetGoal.id) nextStatus = derived;
        return derived === g.status ? g : { ...g, status: derived };
      });

      commit({
        ...prev,
        goals: nextGoals,
        transactions: nextTransactions,
      });
      return { ok: true, newStatus: nextStatus, txId: transactionId };
    },
    [commit],
  );

  const deleteTransaction = useCallback(
    (transactionId: string): SimpleResult => {
      const prev = stateRef.current;
      const targetTx = prev.transactions.find((tx) => tx.id === transactionId);
      if (!targetTx) return { ok: false, error: 'No se encontró el movimiento.' };

      const nextTransactions = prev.transactions.filter((tx) => tx.id !== transactionId);
      if (calculateGoalBalance(targetTx.goalId, nextTransactions) < 0) {
        return {
          ok: false,
          error: 'No puedes borrar este abono: la meta quedaría en negativo. Borra primero los retiros.',
        };
      }

      commit({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== targetTx.goalId) return g;
          const balance = calculateGoalBalance(g.id, nextTransactions);
          return { ...g, status: deriveGoalStatusAfterBalance(g.status, balance, g.targetAmount) };
        }),
        transactions: nextTransactions,
      });
      return { ok: true };
    },
    [commit],
  );

  // ---------------- Budget ---------------- //

  const addIncome = useCallback(
    (input: IncomeInput): IncomeSource => {
      const prev = stateRef.current;
      const entry: IncomeSource = {
        id: generateId(),
        periodMonth: input.periodMonth ?? deriveYearMonthFromDate(input.date),
        name: input.name.trim(),
        amount: roundCurrency(input.amount),
        currency: input.currency,
        date: input.date,
        isFixed: Boolean(input.isFixed),
        note: input.note?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      commit({ ...prev, budget: { ...prev.budget, incomes: [entry, ...prev.budget.incomes] } });
      return entry;
    },
    [commit],
  );

  const updateIncome = useCallback(
    (incomeId: string, input: IncomeInput): void => {
      const prev = stateRef.current;
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          incomes: prev.budget.incomes.map((i) =>
            i.id !== incomeId
              ? i
              : {
                  ...i,
                  name: input.name.trim(),
                  amount: roundCurrency(input.amount),
                  currency: input.currency,
                  date: input.date,
                  periodMonth: input.periodMonth ?? deriveYearMonthFromDate(input.date),
                  isFixed: Boolean(input.isFixed),
                  note: input.note?.trim() || undefined,
                },
          ),
        },
      });
    },
    [commit],
  );

  const deleteIncome = useCallback(
    (incomeId: string): void => {
      const prev = stateRef.current;
      commit({
        ...prev,
        budget: { ...prev.budget, incomes: prev.budget.incomes.filter((i) => i.id !== incomeId) },
      });
    },
    [commit],
  );

  const addExpense = useCallback(
    (input: ExpenseInput): ExpenseEntry => {
      const prev = stateRef.current;
      const entry: ExpenseEntry = {
        id: generateId(),
        periodMonth: input.periodMonth ?? deriveYearMonthFromDate(input.date),
        categoryId: input.categoryId,
        concept: input.concept?.trim() || undefined,
        amount: roundCurrency(input.amount),
        currency: input.currency,
        date: input.date,
        isFixed: Boolean(input.isFixed),
        note: input.note?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      commit({ ...prev, budget: { ...prev.budget, expenses: [entry, ...prev.budget.expenses] } });
      return entry;
    },
    [commit],
  );

  const updateExpense = useCallback(
    (expenseId: string, input: ExpenseInput): void => {
      const prev = stateRef.current;
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          expenses: prev.budget.expenses.map((e) =>
            e.id !== expenseId
              ? e
              : {
                  ...e,
                  categoryId: input.categoryId,
                  concept: input.concept?.trim() || undefined,
                  amount: roundCurrency(input.amount),
                  currency: input.currency,
                  date: input.date,
                  periodMonth: input.periodMonth ?? deriveYearMonthFromDate(input.date),
                  isFixed: Boolean(input.isFixed),
                  note: input.note?.trim() || undefined,
                },
          ),
        },
      });
    },
    [commit],
  );

  const deleteExpense = useCallback(
    (expenseId: string): void => {
      const prev = stateRef.current;
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          expenses: prev.budget.expenses.filter((e) => e.id !== expenseId),
        },
      });
    },
    [commit],
  );

  const createCategory = useCallback(
    (input: ExpenseCategoryInput, limitCtx?: CategoryLimitContext): ExpenseCategory => {
      const prev = stateRef.current;
      const newCategory: ExpenseCategory = {
        id: generateId(),
        name: input.name.trim(),
        icon: input.icon,
        color: input.color,
        note: input.note?.trim() || undefined,
      };
      const nextPeriods = limitCtx
        ? upsertPeriodLimit(
            prev.budget.periods,
            limitCtx.month,
            newCategory.id,
            limitCtx.currency,
            limitCtx.limitAmount,
          )
        : prev.budget.periods;
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          categories: [...prev.budget.categories, newCategory],
          periods: nextPeriods,
        },
      });
      return newCategory;
    },
    [commit],
  );

  const updateCategory = useCallback(
    (
      categoryId: string,
      input: ExpenseCategoryInput,
      limitCtx?: CategoryLimitContext,
    ): void => {
      const prev = stateRef.current;
      const nextPeriods = limitCtx
        ? upsertPeriodLimit(
            prev.budget.periods,
            limitCtx.month,
            categoryId,
            limitCtx.currency,
            limitCtx.limitAmount,
          )
        : prev.budget.periods;
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          categories: prev.budget.categories.map((c) =>
            c.id !== categoryId
              ? c
              : {
                  ...c,
                  name: input.name.trim(),
                  icon: input.icon,
                  color: input.color,
                  note: input.note?.trim() || undefined,
                },
          ),
          periods: nextPeriods,
        },
      });
    },
    [commit],
  );

  const removeCategory = useCallback(
    (categoryId: string): { mode: 'deleted' | 'archived' } => {
      const prev = stateRef.current;
      const hasExpenses = prev.budget.expenses.some((e) => e.categoryId === categoryId);
      const nextCategories = hasExpenses
        ? prev.budget.categories.map((c) =>
            c.id === categoryId ? { ...c, isArchived: true } : c,
          )
        : prev.budget.categories.filter((c) => c.id !== categoryId);
      const nextPeriods = prev.budget.periods.map((p) => ({
        ...p,
        limits: p.limits.filter((l) => l.categoryId !== categoryId),
      }));
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          categories: nextCategories,
          periods: nextPeriods,
        },
      });
      return { mode: hasExpenses ? 'archived' : 'deleted' };
    },
    [commit],
  );

  const setCategoryLimit = useCallback(
    (month: YearMonth, categoryId: string, currency: Currency, limitAmount: number | null): void => {
      const prev = stateRef.current;
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          periods: upsertPeriodLimit(prev.budget.periods, month, categoryId, currency, limitAmount),
        },
      });
    },
    [commit],
  );

  /** Copies fixed incomes/expenses/limits missing in `toMonth`. Idempotent: never duplicates. */
  const cloneMonthFrom = useCallback(
    (fromMonth: YearMonth, toMonth: YearMonth): number => {
      const prev = stateRef.current;
      const cloned = buildClonedMonthEntries(fromMonth, toMonth, prev.budget, generateId);
      const copied = cloned.incomes.length + cloned.expenses.length + cloned.addedLimits;
      if (copied === 0) return 0;

      const otherPeriods = prev.budget.periods.filter((p) => p.month !== toMonth);
      commit({
        ...prev,
        budget: {
          ...prev.budget,
          periods: cloned.period ? [...otherPeriods, cloned.period] : prev.budget.periods,
          incomes: [...cloned.incomes, ...prev.budget.incomes],
          expenses: [...cloned.expenses, ...prev.budget.expenses],
        },
      });
      return copied;
    },
    [commit],
  );

  // ---------------- Backup ---------------- //

  const exportBackup = useCallback(
    (): AppBackupV2 => repository.exportBackup(stateRef.current),
    [repository],
  );

  const parseBackup = useCallback(
    (raw: unknown): BackupParseResult => repository.parseAndValidateBackup(raw),
    [repository],
  );

  const importData = useCallback(
    (nextData: AppStateV2): void => {
      commit(nextData);
    },
    [commit],
  );

  return {
    goals: data.goals,
    transactions: data.transactions,
    budget: data.budget,
    loadNotice,
    saveFailed,
    createGoal,
    updateGoal,
    setGoalArchived,
    deleteGoal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addIncome,
    updateIncome,
    deleteIncome,
    addExpense,
    updateExpense,
    deleteExpense,
    createCategory,
    updateCategory,
    removeCategory,
    setCategoryLimit,
    cloneMonthFrom,
    exportBackup,
    parseBackup,
    importData,
  };
}
