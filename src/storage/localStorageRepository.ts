import { YEAR_MONTH_REGEX } from '../domain/budgetCalculations';
import { calculateGoalBalance, deriveGoalStatusAfterBalance } from '../domain/calculations';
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

const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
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

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && DATE_REGEX.test(value);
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
  if (value.deadline !== undefined && !isDateString(value.deadline)) return false;
  if (value.notes !== undefined && typeof value.notes !== 'string') return false;
  return true;
}

function isValidTransaction(value: unknown, goalIds: Set<string>): value is SavingsTransaction {
  if (!isRecord(value)) return false;
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.goalId)) return false;
  if (!goalIds.has(value.goalId)) return false;
  if (!VALID_TX_TYPES.has(value.type as TransactionType)) return false;
  if (!isPositiveNumber(value.amount)) return false;
  if (!isDateString(value.date) || !isNonEmptyString(value.createdAt)) return false;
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
  if (!isDateString(value.date) || !isNonEmptyString(value.createdAt)) return false;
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
  if (!isDateString(value.date) || !isNonEmptyString(value.createdAt)) return false;
  if (value.isFixed !== undefined && typeof value.isFixed !== 'boolean') return false;
  if (value.note !== undefined && typeof value.note !== 'string') return false;
  return true;
}

interface BudgetValidation {
  ok: true;
  budget: BudgetData;
  dropped: number;
}

function validateBudgetData(
  raw: unknown,
  strict: boolean,
): BudgetValidation | { ok: false; error: string } {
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

  let dropped = 0;

  const categories: ExpenseCategory[] = [];
  const categoryIds = new Set<string>();
  for (const item of raw.categories) {
    if (!isValidExpenseCategory(item)) {
      if (strict) return { ok: false, error: 'Una categoría de presupuesto es inválida.' };
      dropped += 1;
      continue;
    }
    if (categoryIds.has(item.id)) {
      if (strict) {
        return { ok: false, error: 'Hay categorías de presupuesto con IDs duplicados.' };
      }
      dropped += 1;
      continue;
    }
    categoryIds.add(item.id);
    categories.push(item);
  }

  // Guarantee at least one active category so new expenses are never hidden.
  if (!categories.some((c) => !c.isArchived)) {
    for (const def of DEFAULT_EXPENSE_CATEGORIES) {
      if (categoryIds.has(def.id)) continue;
      categories.push({ ...def });
      categoryIds.add(def.id);
    }
  }

  const periods: BudgetPeriod[] = [];
  const seenMonths = new Set<string>();
  for (const item of raw.periods) {
    if (!isValidBudgetPeriod(item, categoryIds)) {
      if (strict) return { ok: false, error: 'Un período de presupuesto es inválido.' };
      dropped += 1;
      continue;
    }
    if (seenMonths.has(item.month)) {
      if (strict) return { ok: false, error: 'Hay meses de presupuesto duplicados.' };
      dropped += 1;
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
      dropped += 1;
      continue;
    }
    if (incomeIds.has(item.id)) {
      if (strict) return { ok: false, error: 'Hay ingresos con IDs duplicados.' };
      dropped += 1;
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
      dropped += 1;
      continue;
    }
    if (expenseIds.has(item.id)) {
      if (strict) return { ok: false, error: 'Hay gastos con IDs duplicados.' };
      dropped += 1;
      continue;
    }
    expenseIds.add(item.id);
    expenses.push(item);
  }

  return { ok: true, budget: { categories, periods, incomes, expenses }, dropped };
}

export function createEmptyAppState(): AppStateV2 {
  return {
    version: 2,
    goals: [],
    transactions: [],
    budget: createEmptyBudgetData(),
  };
}

/** Keep each goal's status consistent with its ledger balance (archived stays archived). */
function reconcileGoalStatuses(
  goals: SavingsGoal[],
  transactions: SavingsTransaction[],
): SavingsGoal[] {
  return goals.map((g) => {
    const status = deriveGoalStatusAfterBalance(
      g.status,
      calculateGoalBalance(g.id, transactions),
      g.targetAmount,
    );
    return status === g.status ? g : { ...g, status };
  });
}

/**
 * LocalStorage-backed implementation of SavingsRepository with:
 * - Non-destructive automatic migration from v1 to v2 (v1 key is never deleted)
 * - Rotating rescue snapshots whenever stored data is corrupt or partially discarded
 * - v1 fallback when v2 is unreadable
 * - Backward-compatible import of both v1 and v2 JSON backups
 */
export class LocalStorageRepository implements SavingsRepository {
  private readonly storage: StorageLike;
  private readonly v2Key: string;
  private readonly v1Key: string;
  private loadNotice: string | null = null;

  constructor(
    storage?: StorageLike,
    v2Key: string = STORAGE_KEY_V2,
    v1Key: string = STORAGE_KEY_V1,
  ) {
    this.storage = storage ?? window.localStorage;
    this.v2Key = v2Key;
    this.v1Key = v1Key;
  }

  consumeLoadNotice(): string | null {
    const notice = this.loadNotice;
    this.loadNotice = null;
    return notice;
  }

  private preserveCorruptSnapshot(raw: string): void {
    try {
      const existing = this.storage.getItem(STORAGE_CORRUPT_SNAPSHOT_KEY);
      if (existing === raw) return;
      if (existing) {
        this.storage.setItem(`${STORAGE_CORRUPT_SNAPSHOT_KEY}_prev`, existing);
      }
      this.storage.setItem(STORAGE_CORRUPT_SNAPSHOT_KEY, raw);
    } catch {
      // Best effort: never let a rescue copy crash the app.
    }
  }

  private sanitize(parsed: Record<string, unknown>): { state: AppStateV2; lossy: boolean } {
    const rawGoals = Array.isArray(parsed.goals) ? parsed.goals : [];
    const rawTxs = Array.isArray(parsed.transactions) ? parsed.transactions : [];

    const goals: SavingsGoal[] = [];
    const goalIds = new Set<string>();
    for (const item of rawGoals) {
      if (isValidGoal(item) && !goalIds.has(item.id)) {
        goalIds.add(item.id);
        goals.push(item);
      }
    }

    const transactions: SavingsTransaction[] = [];
    const txIds = new Set<string>();
    for (const item of rawTxs) {
      if (isValidTransaction(item, goalIds) && !txIds.has(item.id)) {
        txIds.add(item.id);
        transactions.push(item);
      }
    }

    let budget = createEmptyBudgetData();
    let budgetDropped = 0;
    let budgetBroken = false;
    if (isRecord(parsed.budget)) {
      const res = validateBudgetData(parsed.budget, false);
      if (res.ok) {
        budget = res.budget;
        budgetDropped = res.dropped;
      } else {
        budgetBroken = true;
      }
    }

    const lossy =
      goals.length !== rawGoals.length ||
      transactions.length !== rawTxs.length ||
      budgetDropped > 0 ||
      budgetBroken;

    return {
      state: {
        version: 2,
        goals: reconcileGoalStatuses(goals, transactions),
        transactions,
        budget,
      },
      lossy,
    };
  }

  private tryLoadV1(rawV1: string): AppStateV2 | null {
    try {
      const parsedV1: unknown = JSON.parse(rawV1);
      if (!isRecord(parsedV1) || !Array.isArray(parsedV1.goals)) return null;
      return this.sanitize({ ...parsedV1, budget: undefined }).state;
    } catch {
      return null;
    }
  }

  loadAll(): AppStateV2 {
    this.loadNotice = null;
    const rawV2 = this.storage.getItem(this.v2Key);

    if (rawV2) {
      try {
        const parsed: unknown = JSON.parse(rawV2);
        if (isRecord(parsed) && Array.isArray(parsed.goals) && Array.isArray(parsed.transactions)) {
          const { state, lossy } = this.sanitize(parsed);
          if (lossy) {
            this.preserveCorruptSnapshot(rawV2);
            this.loadNotice =
              'Se descartaron registros dañados. Se guardó una copia de rescate en el dispositivo.';
          }
          return state;
        }
      } catch {
        // fall through to rescue path
      }

      this.preserveCorruptSnapshot(rawV2);
      const rawV1 = this.storage.getItem(this.v1Key);
      const rescued = rawV1 ? this.tryLoadV1(rawV1) : null;
      if (rescued) {
        this.loadNotice =
          'Los datos v2 estaban dañados; se recuperaron tus metas desde el respaldo v1.';
        return rescued;
      }
      this.loadNotice =
        'Los datos guardados estaban dañados. Se guardó una copia de rescate en el dispositivo.';
      return createEmptyAppState();
    }

    // Seamless v1 -> v2 migration (keeps v1 untouched as safety backup)
    const rawV1 = this.storage.getItem(this.v1Key);
    if (!rawV1) return createEmptyAppState();

    const migrated = this.tryLoadV1(rawV1);
    if (!migrated) {
      this.preserveCorruptSnapshot(rawV1);
      this.loadNotice =
        'Los datos anteriores estaban dañados. Se guardó una copia de rescate en el dispositivo.';
      return createEmptyAppState();
    }
    try {
      this.storage.setItem(this.v2Key, JSON.stringify(migrated));
    } catch {
      // Migration will be retried on next load; v1 data stays untouched.
    }
    return migrated;
  }

  saveAll(data: AppStateV2): boolean {
    try {
      this.storage.setItem(this.v2Key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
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

    for (const goal of goals) {
      if (calculateGoalBalance(goal.id, transactions) < 0) {
        return {
          ok: false,
          error: `La meta «${goal.name}» queda con saldo negativo en el respaldo.`,
        };
      }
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
        goals: reconcileGoalStatuses(goals, transactions),
        transactions,
        budget,
      },
    };
  }
}

export const defaultRepository =
  typeof window !== 'undefined' ? new LocalStorageRepository(window.localStorage) : null;
