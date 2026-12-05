import { YEAR_MONTH_REGEX } from '../domain/budgetCalculations';
import {
  createEmptyBudgetData,
  DEFAULT_EXPENSE_CATEGORIES,
  type BudgetCategoryIcon,
  type BudgetData,
  type BudgetPeriod,
  type CategoryBudgetLimit,
  type ExpenseCategory,
  type ExpenseEntry,
  type IncomeSource,
} from '../types/budget';
import {
  GOAL_CATEGORIES,
  GOAL_COLOR_TOKENS,
  type AppBackupV2,
  type AppStateV2,
  type Currency,
  type GoalCategory,
  type GoalColor,
  type GoalStatus,
  type SavingsGoal,
  type SavingsTransaction,
  type TransactionType,
} from '../types/savings';
import type { BackupParseResult, SavingsRepository, StorageLike } from './repository';

export const STORAGE_KEY_V1 = 'mis_metas_ahorro_v1';
export const STORAGE_KEY_V2 = 'mis_metas_ahorro_v2';
export const STORAGE_CORRUPT_SNAPSHOT_KEY = 'mis_metas_ahorro_corrupt_snapshot';
/** Legacy export alias preserved for existing tests/imports. */
export const STORAGE_KEY = STORAGE_KEY_V1;

const VALID_CURRENCIES = new Set<Currency>(['DOP', 'USD']);
const VALID_STATUSES = new Set<GoalStatus>(['active', 'completed', 'archived']);
const VALID_TX_TYPES = new Set<TransactionType>(['deposit', 'withdrawal']);
const VALID_CATEGORIES = new Set<GoalCategory>(GOAL_CATEGORIES.map((c) => c.id));
const VALID_COLORS = new Set<GoalColor>(Object.keys(GOAL_COLOR_TOKENS) as GoalColor[]);
const VALID_BUDGET_ICONS = new Set<BudgetCategoryIcon>([
  'home',
  'utensils',
  'car',
  'zap',
  'heart',
  'graduation',
  'gamepad',
  'shopping',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isValidGoal(value: unknown): value is SavingsGoal {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return false;
  if (!isPositiveNumber(value.targetAmount)) return false;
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
  if (!isPositiveNumber(value.amount)) return false;
  if (!isNonEmptyString(value.date) || !isNonEmptyString(value.createdAt)) return false;
  if (value.note !== undefined && typeof value.note !== 'string') return false;
  if (
    value.budgetPeriodMonth !== undefined &&
    (typeof value.budgetPeriodMonth !== 'string' || !YEAR_MONTH_REGEX.test(value.budgetPeriodMonth))
  ) {
    return false;
  }
  return true;
}

function isValidExpenseCategory(value: unknown): value is ExpenseCategory {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return false;
  if (!VALID_BUDGET_ICONS.has(value.icon as BudgetCategoryIcon)) return false;
  if (!VALID_COLORS.has(value.color as GoalColor)) return false;
  if (value.isArchived !== undefined && typeof value.isArchived !== 'boolean') return false;
  return true;
}

function isValidCategoryLimit(
  value: unknown,
  categoryIds: Set<string>,
): value is CategoryBudgetLimit {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.categoryId) || !categoryIds.has(value.categoryId)) return false;
  if (!VALID_CURRENCIES.has(value.currency as Currency)) return false;
  if (!isPositiveNumber(value.limitAmount)) return false;
  return true;
}

function isValidBudgetPeriod(value: unknown, categoryIds: Set<string>): value is BudgetPeriod {
  if (!isRecord(value)) return false;
  if (typeof value.month !== 'string' || !YEAR_MONTH_REGEX.test(value.month)) return false;
  if (!Array.isArray(value.limits) || !isNonEmptyString(value.createdAt)) return false;
  return value.limits.every((l) => isValidCategoryLimit(l, categoryIds));
}

function isValidIncomeSource(value: unknown): value is IncomeSource {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.name)) return false;
  if (typeof value.periodMonth !== 'string' || !YEAR_MONTH_REGEX.test(value.periodMonth)) {
    return false;
  }
  if (!isPositiveNumber(value.amount)) return false;
  if (!VALID_CURRENCIES.has(value.currency as Currency)) return false;
  if (!isNonEmptyString(value.date) || !isNonEmptyString(value.createdAt)) return false;
  if (value.isFixed !== undefined && typeof value.isFixed !== 'boolean') return false;
  if (value.note !== undefined && typeof value.note !== 'string') return false;
  return true;
}

function isValidExpenseEntry(value: unknown, categoryIds: Set<string>): value is ExpenseEntry {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.categoryId)) return false;
  if (!categoryIds.has(value.categoryId)) return false;
  if (typeof value.periodMonth !== 'string' || !YEAR_MONTH_REGEX.test(value.periodMonth)) {
    return false;
  }
  if (!isPositiveNumber(value.amount)) return false;
  if (!VALID_CURRENCIES.has(value.currency as Currency)) return false;
  if (!isNonEmptyString(value.date) || !isNonEmptyString(value.createdAt)) return false;
  if (value.isFixed !== undefined && typeof value.isFixed !== 'boolean') return false;
  if (value.note !== undefined && typeof value.note !== 'string') return false;
  return true;
}

function validateBudgetData(
  raw: unknown,
  strict: boolean,
): { ok: true; budget: BudgetData } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: 'El bloque de presupuesto es inválido.' };
  }
  if (
    !Array.isArray(raw.categories) ||
    !Array.isArray(raw.periods) ||
    !Array.isArray(raw.incomes) ||
    !Array.isArray(raw.expenses)
  ) {
    return { ok: false, error: 'Faltan listas requeridas en el módulo de presupuesto.' };
  }

  const categories: ExpenseCategory[] = [];
  const categoryIds = new Set<string>();
  for (const item of raw.categories) {
    if (!isValidExpenseCategory(item)) {
      if (strict) return { ok: false, error: 'Una categoría de presupuesto es inválida.' };
      continue;
    }
    if (categoryIds.has(item.id)) {
      if (strict) {
        return { ok: false, error: 'Hay categorías de presupuesto con IDs duplicados.' };
      }
      continue;
    }
    categoryIds.add(item.id);
    categories.push(item);
  }

  // Ensure default categories exist if empty
  if (categories.length === 0) {
    for (const def of DEFAULT_EXPENSE_CATEGORIES) {
      categories.push({ ...def });
      categoryIds.add(def.id);
    }
  }

  const periods: BudgetPeriod[] = [];
  const seenMonths = new Set<string>();
  for (const item of raw.periods) {
    if (!isValidBudgetPeriod(item, categoryIds)) {
      if (strict) return { ok: false, error: 'Un período de presupuesto es inválido.' };
      continue;
    }
    if (seenMonths.has(item.month)) {
      if (strict) return { ok: false, error: 'Hay meses de presupuesto duplicados.' };
      continue;
    }
    seenMonths.add(item.month);
    periods.push(item);
  }

  const incomes: IncomeSource[] = [];
  const incomeIds = new Set<string>();
  for (const item of raw.incomes) {
    if (!isValidIncomeSource(item)) {
      if (strict) return { ok: false, error: 'Un ingreso registrado es inválido.' };
      continue;
    }
    if (incomeIds.has(item.id)) {
      if (strict) return { ok: false, error: 'Hay ingresos con IDs duplicados.' };
      continue;
    }
    incomeIds.add(item.id);
    incomes.push(item);
  }

  const expenses: ExpenseEntry[] = [];
  const expenseIds = new Set<string>();
  for (const item of raw.expenses) {
    if (!isValidExpenseEntry(item, categoryIds)) {
      if (strict) {
        return {
          ok: false,
          error: 'Un gasto del presupuesto es inválido o apunta a una categoría inexistente.',
        };
      }
      continue;
    }
    if (expenseIds.has(item.id)) {
      if (strict) return { ok: false, error: 'Hay gastos con IDs duplicados.' };
      continue;
    }
    expenseIds.add(item.id);
    expenses.push(item);
  }

  return { ok: true, budget: { categories, periods, incomes, expenses } };
}

export function createEmptyAppState(): AppStateV2 {
  return {
    version: 2,
    goals: [],
    transactions: [],
    budget: createEmptyBudgetData(),
  };
}

/**
 * LocalStorage-backed implementation of SavingsRepository with:
 * - Non-destructive automatic migration from v1 ('mis_metas_ahorro_v1') to v2 ('mis_metas_ahorro_v2')
 * - Corrupt payload snapshot preservation
 * - Backward-compatible import of both v1 and v2 JSON backups
 */
export class LocalStorageRepository implements SavingsRepository {
  private readonly storage: StorageLike;
  private readonly v2Key: string;
  private readonly v1Key: string;

  constructor(
    storage?: StorageLike,
    v2Key: string = STORAGE_KEY_V2,
    v1Key: string = STORAGE_KEY_V1,
  ) {
    this.storage = storage ?? window.localStorage;
    this.v2Key = v2Key;
    this.v1Key = v1Key;
  }

  loadAll(): AppStateV2 {
    const rawV2 = this.storage.getItem(this.v2Key);
    if (rawV2) {
      try {
        const parsed: unknown = JSON.parse(rawV2);
        if (
          isRecord(parsed) &&
          Array.isArray(parsed.goals) &&
          Array.isArray(parsed.transactions)
        ) {
          const goals = parsed.goals.filter(isValidGoal);
          const goalIds = new Set(goals.map((g) => g.id));
          const transactions = parsed.transactions.filter((tx) =>
            isValidTransaction(tx, goalIds),
          );
          const budgetRes = isRecord(parsed.budget)
            ? validateBudgetData(parsed.budget, false)
            : { ok: true as const, budget: createEmptyBudgetData() };
          return {
            version: 2,
            goals,
            transactions,
            budget: budgetRes.ok ? budgetRes.budget : createEmptyBudgetData(),
          };
        }
        this.storage.setItem(STORAGE_CORRUPT_SNAPSHOT_KEY, rawV2);
      } catch {
        this.storage.setItem(STORAGE_CORRUPT_SNAPSHOT_KEY, rawV2);
      }
      return createEmptyAppState();
    }

    // Attempt seamless v1 -> v2 migration (keeps v1 untouched as safety backup)
    const rawV1 = this.storage.getItem(this.v1Key);
    if (!rawV1) return createEmptyAppState();

    try {
      const parsedV1: unknown = JSON.parse(rawV1);
      if (
        !isRecord(parsedV1) ||
        !Array.isArray(parsedV1.goals) ||
        !Array.isArray(parsedV1.transactions)
      ) {
        this.storage.setItem(STORAGE_CORRUPT_SNAPSHOT_KEY, rawV1);
        return createEmptyAppState();
      }
      const goals = parsedV1.goals.filter(isValidGoal);
      const goalIds = new Set(goals.map((g) => g.id));
      const transactions = parsedV1.transactions.filter((tx) =>
        isValidTransaction(tx, goalIds),
      );
      const migrated: AppStateV2 = {
        version: 2,
        goals,
        transactions,
        budget: createEmptyBudgetData(),
      };
      this.storage.setItem(this.v2Key, JSON.stringify(migrated));
      return migrated;
    } catch {
      this.storage.setItem(STORAGE_CORRUPT_SNAPSHOT_KEY, rawV1);
      return createEmptyAppState();
    }
  }

  saveAll(data: AppStateV2): void {
    this.storage.setItem(this.v2Key, JSON.stringify(data));
  }

  exportBackup(data: AppStateV2): AppBackupV2 {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      goals: data.goals,
      transactions: data.transactions,
      budget: data.budget,
    };
  }

  parseAndValidateBackup(raw: unknown): BackupParseResult {
    if (!isRecord(raw)) {
      return { ok: false, error: 'El archivo no tiene un formato JSON válido.' };
    }
    if (raw.version !== 1 && raw.version !== 2) {
      return {
        ok: false,
        error: 'Versión de respaldo no compatible (se esperaba versión 1 o 2).',
      };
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

    let budget = createEmptyBudgetData();
    if (raw.version === 2) {
      const budgetResult = validateBudgetData(raw.budget, true);
      if (!budgetResult.ok) {
        return budgetResult;
      }
      budget = budgetResult.budget;
    }

    return {
      ok: true,
      data: {
        version: 2,
        goals,
        transactions,
        budget,
      },
    };
  }
}

export const defaultRepository =
  typeof window !== 'undefined' ? new LocalStorageRepository(window.localStorage) : null;
