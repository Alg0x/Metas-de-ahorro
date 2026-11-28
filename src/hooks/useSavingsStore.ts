import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  calculateGoalBalance,
  deriveGoalStatusAfterBalance,
  roundCurrency,
  validateTransaction,
} from '../domain/calculations';
import { LocalStorageRepository, STORAGE_KEY } from '../storage/localStorageRepository';
import type { BackupParseResult, SavingsRepository } from '../storage/repository';
import type {
  AppBackupV1,
  Currency,
  GoalCategory,
  GoalColor,
  GoalStatus,
  SavingsData,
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
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useSavingsStore(customRepository?: SavingsRepository) {
  const repository = useMemo<SavingsRepository>(
    () => customRepository ?? new LocalStorageRepository(window.localStorage, STORAGE_KEY),
    [customRepository],
  );

  const [data, setData] = useState<SavingsData>(() => repository.loadAll());

  useEffect(() => {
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
          const balance = calculateGoalBalance(goal.id, prev.transactions);
          const nextStatus = deriveGoalStatusAfterBalance(goal.status, balance, target);
          return {
            ...goal,
            name: patch.name.trim(),
            targetAmount: target,
            currency: patch.currency,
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
      goals: prev.goals.filter((g) => g.id !== goalId),
      transactions: prev.transactions.filter((tx) => tx.goalId !== goalId),
    }));
  }, []);

  const addTransaction = useCallback(
    (
      input: TransactionInput,
    ): { ok: true; newStatus: GoalStatus } | { ok: false; error: string } => {
      const targetGoal = data.goals.find((g) => g.id === input.goalId);
      if (!targetGoal) {
        return { ok: false, error: 'No se encontró la meta seleccionada.' };
      }

      const amount = roundCurrency(input.amount);
      const currentBalance = calculateGoalBalance(targetGoal.id, data.transactions);
      const validation = validateTransaction(input.type, amount, currentBalance);
      if (!validation.ok) {
        return validation;
      }

      const nextBalance = roundCurrency(
        currentBalance + (input.type === 'deposit' ? amount : -amount),
      );
      const nextStatus = deriveGoalStatusAfterBalance(
        targetGoal.status,
        nextBalance,
        targetGoal.targetAmount,
      );

      const newTx: SavingsTransaction = {
        id: generateId(),
        goalId: targetGoal.id,
        type: input.type,
        amount,
        note: input.note?.trim() || undefined,
        date: input.date,
        createdAt: new Date().toISOString(),
      };

      setData((prev) => {
        const nextTransactions = [newTx, ...prev.transactions];
        return {
          goals: prev.goals.map((g) => {
            if (g.id !== targetGoal.id) return g;
            const recomputedBalance = calculateGoalBalance(g.id, nextTransactions);
            return {
              ...g,
              status: deriveGoalStatusAfterBalance(g.status, recomputedBalance, g.targetAmount),
            };
          }),
          transactions: nextTransactions,
        };
      });

      return { ok: true, newStatus: nextStatus };
    },
    [data.goals, data.transactions],
  );

  const deleteTransaction = useCallback((transactionId: string): void => {
    setData((prev) => {
      const targetTx = prev.transactions.find((tx) => tx.id === transactionId);
      if (!targetTx) return prev;
      const nextTransactions = prev.transactions.filter((tx) => tx.id !== transactionId);

      return {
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

  const exportBackup = useCallback((): AppBackupV1 => {
    return repository.exportBackup(data);
  }, [data, repository]);

  const parseBackup = useCallback(
    (raw: unknown): BackupParseResult => repository.parseAndValidateBackup(raw),
    [repository],
  );

  const importData = useCallback((nextData: SavingsData): void => {
    setData(nextData);
  }, []);

  return {
    goals: data.goals,
    transactions: data.transactions,
    createGoal,
    updateGoal,
    setGoalArchived,
    deleteGoal,
    addTransaction,
    deleteTransaction,
    exportBackup,
    parseBackup,
    importData,
  };
}
