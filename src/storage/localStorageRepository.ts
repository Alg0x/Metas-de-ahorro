import {
  GOAL_CATEGORIES,
  GOAL_COLOR_TOKENS,
  type AppBackupV1,
  type Currency,
  type GoalCategory,
  type GoalColor,
  type GoalStatus,
  type SavingsData,
  type SavingsGoal,
  type SavingsTransaction,
  type TransactionType,
} from '../types/savings';
import type { BackupParseResult, SavingsRepository, StorageLike } from './repository';

export const STORAGE_KEY = 'mis_metas_ahorro_v1';

const VALID_CURRENCIES = new Set<Currency>(['DOP', 'USD']);
const VALID_STATUSES = new Set<GoalStatus>(['active', 'completed', 'archived']);
const VALID_TX_TYPES = new Set<TransactionType>(['deposit', 'withdrawal']);
const VALID_CATEGORIES = new Set<GoalCategory>(GOAL_CATEGORIES.map((c) => c.id));
const VALID_COLORS = new Set<GoalColor>(Object.keys(GOAL_COLOR_TOKENS) as GoalColor[]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidGoal(value: unknown): value is SavingsGoal {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return false;
  if (typeof value.targetAmount !== 'number' || !Number.isFinite(value.targetAmount) || value.targetAmount <= 0) {
    return false;
  }
  if (!VALID_CURRENCIES.has(value.currency as Currency)) return false;
  if (!VALID_STATUSES.has(value.status as GoalStatus)) return false;
  if (!VALID_CATEGORIES.has(value.category as GoalCategory)) return false;
  if (!VALID_COLORS.has(value.color as GoalColor)) return false;
  if (!isNonEmptyString(value.createdAt)) return false;
  if (value.deadline !== undefined && typeof value.deadline !== 'string') return false;
  if (value.notes !== undefined && typeof value.notes !== 'string') return false;
  return true;
}

function isValidTransaction(value: unknown, goalIds: Set<string>): value is SavingsTransaction {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.goalId)) return false;
  if (!goalIds.has(value.goalId)) return false;
  if (!VALID_TX_TYPES.has(value.type as TransactionType)) return false;
  if (typeof value.amount !== 'number' || !Number.isFinite(value.amount) || value.amount <= 0) {
    return false;
  }
  if (!isNonEmptyString(value.date) || !isNonEmptyString(value.createdAt)) return false;
  if (value.note !== undefined && typeof value.note !== 'string') return false;
  return true;
}

/** LocalStorage-backed implementation of SavingsRepository with strict backup validation. */
export class LocalStorageRepository implements SavingsRepository {
  private readonly storage: StorageLike;
  private readonly storageKey: string;

  constructor(storage?: StorageLike, storageKey: string = STORAGE_KEY) {
    this.storage = storage ?? window.localStorage;
    this.storageKey = storageKey;
  }

  loadAll(): SavingsData {
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return { goals: [], transactions: [] };

      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed) || !Array.isArray(parsed.goals) || !Array.isArray(parsed.transactions)) {
        return { goals: [], transactions: [] };
      }

      const goals = parsed.goals.filter(isValidGoal);
      const goalIds = new Set(goals.map((g) => g.id));
      const transactions = parsed.transactions.filter((tx) => isValidTransaction(tx, goalIds));

      return { goals, transactions };
    } catch {
      return { goals: [], transactions: [] };
    }
  }

  saveAll(data: SavingsData): void {
    this.storage.setItem(this.storageKey, JSON.stringify(data));
  }

  exportBackup(data: SavingsData): AppBackupV1 {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      goals: data.goals,
      transactions: data.transactions,
    };
  }

  parseAndValidateBackup(raw: unknown): BackupParseResult {
    if (!isRecord(raw)) {
      return { ok: false, error: 'El archivo no tiene un formato JSON válido.' };
    }
    if (raw.version !== 1) {
      return { ok: false, error: 'Versión de respaldo no compatible (se esperaba versión 1).' };
    }
    if (!Array.isArray(raw.goals) || !Array.isArray(raw.transactions)) {
      return { ok: false, error: 'Faltan las listas de metas o movimientos en el respaldo.' };
    }

    const goals: SavingsGoal[] = [];
    const goalIds = new Set<string>();
    for (const item of raw.goals) {
      if (!isValidGoal(item)) {
        return { ok: false, error: 'Una de las metas en el archivo está dañada o incompleta.' };
      }
      if (goalIds.has(item.id)) {
        return { ok: false, error: 'El respaldo contiene metas con identificadores duplicados.' };
      }
      goalIds.add(item.id);
      goals.push(item);
    }

    const transactions: SavingsTransaction[] = [];
    const txIds = new Set<string>();
    for (const item of raw.transactions) {
      if (!isValidTransaction(item, goalIds)) {
        return {
          ok: false,
          error: 'Un movimiento del respaldo es inválido o apunta a una meta inexistente.',
        };
      }
      if (txIds.has(item.id)) {
        return { ok: false, error: 'El respaldo contiene movimientos con identificadores duplicados.' };
      }
      txIds.add(item.id);
      transactions.push(item);
    }

    return { ok: true, data: { goals, transactions } };
  }
}

export const defaultRepository =
  typeof window !== 'undefined' ? new LocalStorageRepository(window.localStorage) : null;
