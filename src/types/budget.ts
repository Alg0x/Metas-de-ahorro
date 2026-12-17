import type { Currency, GoalColor } from './savings';

export type YearMonth = string;

export type BudgetCategoryIcon =
  | 'home'
  | 'utensils'
  | 'car'
  | 'zap'
  | 'heart'
  | 'graduation'
  | 'gamepad'
  | 'shopping'
  | 'briefcase'
  | 'paw'
  | 'plane'
  | 'credit-card';

export interface BudgetCategoryIconOption {
  id: BudgetCategoryIcon;
  label: string;
}

export const BUDGET_CATEGORY_ICONS: readonly BudgetCategoryIconOption[] = [
  { id: 'home', label: 'Hogar' },
  { id: 'utensils', label: 'Comida' },
  { id: 'car', label: 'Transporte' },
  { id: 'zap', label: 'Servicios' },
  { id: 'graduation', label: 'Estudios' },
  { id: 'heart', label: 'Salud' },
  { id: 'gamepad', label: 'Ocio' },
  { id: 'shopping', label: 'Compras' },
  { id: 'briefcase', label: 'Trabajo' },
  { id: 'paw', label: 'Mascota' },
  { id: 'plane', label: 'Viajes' },
  { id: 'credit-card', label: 'Deudas' },
];

export interface ExpenseCategory {
  id: string;
  name: string;
  icon: BudgetCategoryIcon;
  color: GoalColor;
  note?: string;
  isArchived?: boolean;
}

export interface CategoryBudgetLimit {
  categoryId: string;
  currency: Currency;
  limitAmount: number;
}

export interface BudgetPeriod {
  month: YearMonth;
  limits: CategoryBudgetLimit[];
  createdAt: string;
}

export interface IncomeSource {
  id: string;
  periodMonth: YearMonth;
  name: string;
  amount: number;
  currency: Currency;
  date: string;
  isFixed?: boolean;
  note?: string;
  createdAt: string;
}

export interface ExpenseEntry {
  id: string;
  periodMonth: YearMonth;
  categoryId: string;
  /** Short specific item/concept (e.g. "Snickers", "Uber clínica"). Optional for v2 backwards compat. */
  concept?: string;
  amount: number;
  currency: Currency;
  date: string;
  isFixed?: boolean;
  /** Optional extra description / reason why the expense was made. */
  note?: string;
  createdAt: string;
}

export interface BudgetData {
  categories: ExpenseCategory[];
  periods: BudgetPeriod[];
  incomes: IncomeSource[];
  expenses: ExpenseEntry[];
}

export const DEFAULT_EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  { id: 'vivienda', name: 'Vivienda', icon: 'home', color: 'sky' },
  { id: 'alimentacion', name: 'Comida', icon: 'utensils', color: 'amber' },
  { id: 'transporte', name: 'Transporte', icon: 'car', color: 'teal' },
  { id: 'servicios', name: 'Servicios', icon: 'zap', color: 'violet' },
  { id: 'educacion', name: 'Estudios', icon: 'graduation', color: 'emerald' },
  { id: 'salud', name: 'Salud / Gym', icon: 'heart', color: 'rose' },
  { id: 'ocio', name: 'Salidas / Ocio', icon: 'gamepad', color: 'violet' },
  { id: 'otros', name: 'Otros', icon: 'shopping', color: 'teal' },
];

export function createEmptyBudgetData(): BudgetData {
  return {
    categories: DEFAULT_EXPENSE_CATEGORIES.map((c) => ({ ...c })),
    periods: [],
    incomes: [],
    expenses: [],
  };
}
