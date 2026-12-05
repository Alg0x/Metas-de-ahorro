import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  amount: number;
  currency: Currency;
  date: string;
  periodMonth?: YearMonth;
  isFixed?: boolean;
  note?: string;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useSavingsStore(customRepository?: SavingsRepository) {
  const repository = useMemo<SavingsRepository>(
    () =>
      customRepository ??
      new LocalStorageRepository(window.localStorage, STORAGE_KEY_V2, STORAGE_KEY_V1),
    [customRepository],
  );

  const [data, setData] = useState<AppStateV2>(() => repository.loadAll());
  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    repository.saveAll(data);
  }, [data, repository]);

  const createGoal = useCallback((input: GoalInput): SavingsGoal => {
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

    setData((prev) => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
    }));

    return newGoal;
  }, []);

  const updateGoal = useCallback((goalId: string, patch: GoalInput): void => {
    setData((prev) => {
      const target = roundCurrency(patch.targetAmount);
      return {
        ...prev,
        goals: prev.goals.map((goal) => {
          if (goal.id !== goalId) return goal;
          const hasMovements = prev.transactions.some((tx) => tx.goalId === goal.id);
          const safeCurrency = hasMovements ? goal.currency : patch.currency;
          const balance = calculateGoalBalance(goal.id, prev.transactions);
          const nextStatus = deriveGoalStatusAfterBalance(goal.status, balance, target);
          return {
            ...goal,
            name: patch.name.trim(),
            targetAmount: target,
            currency: safeCurrency,
            deadline: patch.deadline?.trim() || undefined,
            category: patch.category,
            color: patch.color,
            notes: patch.notes?.trim() || undefined,
            status: nextStatus,
          };
        }),
      };
    });
  }, []);

  const setGoalArchived = useCallback((goalId: string, archived: boolean): void => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) => {
        if (goal.id !== goalId) return goal;
        if (archived) {
          return { ...goal, status: 'archived' };
        }
        const balance = calculateGoalBalance(goal.id, prev.transactions);
        return {
          ...goal,
          status: deriveGoalStatusAfterBalance('active', balance, goal.targetAmount),
        };
      }),
    }));
  }, []);

  const deleteGoal = useCallback((goalId: string): void => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
      transactions: prev.transactions.filter((tx) => tx.goalId !== goalId),
    }));
  }, []);

  const addTransaction = useCallback(
    (
      input: TransactionInput,
    ): { ok: true; newStatus: GoalStatus; txId: string } | { ok: false; error: string } => {
      let outcome:
        | { ok: true; newStatus: GoalStatus; txId: string }
        | { ok: false; error: string } = {
        ok: false,
        error: 'No se encontró la meta seleccionada.',
      };

      const txId = generateId();

      setData((prev) => {
        const targetGoal = prev.goals.find((g) => g.id === input.goalId);
        if (!targetGoal) {
          outcome = { ok: false, error: 'No se encontró la meta seleccionada.' };
          return prev;
        }

        const amount = roundCurrency(input.amount);
        const currentBalance = calculateGoalBalance(targetGoal.id, prev.transactions);
        const validation = validateTransaction(input.type, amount, currentBalance);
        if (!validation.ok) {
          outcome = validation;
          return prev;
        }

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
        outcome = { ok: true, newStatus: nextStatus, txId };

        return {
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === targetGoal.id ? { ...g, status: nextStatus } : g,
          ),
          transactions: nextTransactions,
        };
      });

      return outcome;
    },
    [],
  );

  const deleteTransaction = useCallback((transactionId: string): void => {
    setData((prev) => {
      const targetTx = prev.transactions.find((tx) => tx.id === transactionId);
      if (!targetTx) return prev;
      const nextTransactions = prev.transactions.filter((tx) => tx.id !== transactionId);

      return {
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== targetTx.goalId) return g;
          const balance = calculateGoalBalance(g.id, nextTransactions);
          return {
            ...g,
            status: deriveGoalStatusAfterBalance(g.status, balance, g.targetAmount),
          };
        }),
        transactions: nextTransactions,
      };
    });
  }, []);

  // ---------------- Budget Actions ---------------- //

  const addIncome = useCallback((input: IncomeInput): IncomeSource => {
    const periodMonth = input.periodMonth ?? deriveYearMonthFromDate(input.date);
    const entry: IncomeSource = {
      id: generateId(),
      periodMonth,
      name: input.name.trim(),
      amount: roundCurrency(input.amount),
      currency: input.currency,
      date: input.date,
      isFixed: Boolean(input.isFixed),
      note: input.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      budget: {
        ...prev.budget,
        incomes: [entry, ...prev.budget.incomes],
      },
    }));

    return entry;
  }, []);

  const deleteIncome = useCallback((incomeId: string): void => {
    setData((prev) => ({
      ...prev,
      budget: {
        ...prev.budget,
        incomes: prev.budget.incomes.filter((i) => i.id !== incomeId),
      },
    }));
  }, []);

  const addExpense = useCallback((input: ExpenseInput): ExpenseEntry => {
    const periodMonth = input.periodMonth ?? deriveYearMonthFromDate(input.date);
    const entry: ExpenseEntry = {
      id: generateId(),
      periodMonth,
      categoryId: input.categoryId,
      amount: roundCurrency(input.amount),
      currency: input.currency,
      date: input.date,
      isFixed: Boolean(input.isFixed),
      note: input.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    setData((prev) => ({
      ...prev,
      budget: {
        ...prev.budget,
        expenses: [entry, ...prev.budget.expenses],
      },
    }));

    return entry;
  }, []);

  const deleteExpense = useCallback((expenseId: string): void => {
    setData((prev) => ({
      ...prev,
      budget: {
        ...prev.budget,
        expenses: prev.budget.expenses.filter((e) => e.id !== expenseId),
      },
    }));
  }, []);

  const setCategoryLimit = useCallback(
    (month: YearMonth, categoryId: string, currency: Currency, limitAmount: number | null): void => {
      setData((prev) => {
        const existingPeriod = prev.budget.periods.find((p) => p.month === month);
        const filteredLimits = (existingPeriod?.limits ?? []).filter(
          (l) => !(l.categoryId === categoryId && l.currency === currency),
        );

        const nextLimits =
          limitAmount !== null && limitAmount > 0
            ? [
                ...filteredLimits,
                { categoryId, currency, limitAmount: roundCurrency(limitAmount) },
              ]
            : filteredLimits;

        const nextPeriods = existingPeriod
          ? prev.budget.periods.map((p) =>
              p.month === month ? { ...p, limits: nextLimits } : p,
            )
          : [
              ...prev.budget.periods,
              { month, limits: nextLimits, createdAt: new Date().toISOString() },
            ];

        return {
          ...prev,
          budget: {
            ...prev.budget,
            periods: nextPeriods,
          },
        };
      });
    },
    [],
  );

  const cloneMonthFrom = useCallback((fromMonth: YearMonth, toMonth: YearMonth): number => {
    let copiedCount = 0;
    setData((prev) => {
      const cloned = buildClonedMonthEntries(
        fromMonth,
        toMonth,
        prev.budget,
        generateId,
      );
      copiedCount =
        cloned.incomes.length +
        cloned.expenses.length +
        (cloned.period?.limits.length ?? 0);

      if (copiedCount === 0) return prev;

      const otherPeriods = prev.budget.periods.filter((p) => p.month !== toMonth);
      return {
        ...prev,
        budget: {
          ...prev.budget,
          periods: cloned.period ? [...otherPeriods, cloned.period] : otherPeriods,
          incomes: [...cloned.incomes, ...prev.budget.incomes],
          expenses: [...cloned.expenses, ...prev.budget.expenses],
        },
      };
    });
    return copiedCount;
  }, []);

  const exportBackup = useCallback((): AppBackupV2 => {
    return repository.exportBackup(data);
  }, [data, repository]);

  const parseBackup = useCallback(
    (raw: unknown): BackupParseResult => repository.parseAndValidateBackup(raw),
    [repository],
  );

  const importData = useCallback((nextData: AppStateV2): void => {
    setData(nextData);
  }, []);

  return {
    goals: data.goals,
    transactions: data.transactions,
    budget: data.budget,
    createGoal,
    updateGoal,
    setGoalArchived,
    deleteGoal,
    addTransaction,
    deleteTransaction,
    addIncome,
    deleteIncome,
    addExpense,
    deleteExpense,
    setCategoryLimit,
    cloneMonthFrom,
    exportBackup,
    parseBackup,
    importData,
  };
}
