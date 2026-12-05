import type { BudgetData } from './budget';

export type Currency = 'DOP' | 'USD';

export type GoalStatus = 'active' | 'completed' | 'archived';

export type TransactionType = 'deposit' | 'withdrawal';

export type GoalCategory =
  | 'vehiculo'
  | 'emergencia'
  | 'educacion'
  | 'tecnologia'
  | 'viaje'
  | 'hogar'
  | 'negocio'
  | 'otro';

export type GoalColor = 'emerald' | 'sky' | 'amber' | 'violet' | 'rose' | 'teal';

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currency: Currency;
  deadline?: string;
  category: GoalCategory;
  color: GoalColor;
  notes?: string;
  status: GoalStatus;
  createdAt: string;
}

export interface SavingsTransaction {
  id: string;
  goalId: string;
  type: TransactionType;
  amount: number;
  note?: string;
  date: string;
  createdAt: string;
  /** Optional 'YYYY-MM' budget period linked to this savings transaction. */
  budgetPeriodMonth?: string;
}

export interface SavingsData {
  goals: SavingsGoal[];
  transactions: SavingsTransaction[];
}

export interface AppStateV2 {
  version: 2;
  goals: SavingsGoal[];
  transactions: SavingsTransaction[];
  budget: BudgetData;
}

export interface AppBackupV1 {
  version: 1;
  exportedAt: string;
  goals: SavingsGoal[];
  transactions: SavingsTransaction[];
}

export interface AppBackupV2 {
  version: 2;
  exportedAt: string;
  goals: SavingsGoal[];
  transactions: SavingsTransaction[];
  budget: BudgetData;
}

export interface CategoryMeta {
  id: GoalCategory;
  label: string;
}

export const GOAL_CATEGORIES: readonly CategoryMeta[] = [
  { id: 'vehiculo', label: 'Vehículo' },
  { id: 'emergencia', label: 'Emergencia' },
  { id: 'educacion', label: 'Estudios' },
  { id: 'tecnologia', label: 'Tecnología' },
  { id: 'viaje', label: 'Viaje' },
  { id: 'hogar', label: 'Hogar' },
  { id: 'negocio', label: 'Negocio' },
  { id: 'otro', label: 'Otro' },
] as const;

export interface GoalColorToken {
  id: GoalColor;
  label: string;
  bar: string;
  iconBg: string;
  iconText: string;
  badge: string;
  swatch: string;
  ring: string;
}

export const GOAL_COLOR_TOKENS: Record<GoalColor, GoalColorToken> = {
  emerald: {
    id: 'emerald',
    label: 'Esmeralda',
    bar: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    swatch: 'bg-emerald-500',
    ring: 'ring-emerald-500',
  },
  sky: {
    id: 'sky',
    label: 'Azul cielo',
    bar: 'bg-sky-500',
    iconBg: 'bg-sky-500/15',
    iconText: 'text-sky-600 dark:text-sky-400',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
    swatch: 'bg-sky-500',
    ring: 'ring-sky-500',
  },
  amber: {
    id: 'amber',
    label: 'Ámbar',
    bar: 'bg-amber-500',
    iconBg: 'bg-amber-500/15',
    iconText: 'text-amber-600 dark:text-amber-400',
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    swatch: 'bg-amber-500',
    ring: 'ring-amber-500',
  },
  violet: {
    id: 'violet',
    label: 'Violeta',
    bar: 'bg-violet-500',
    iconBg: 'bg-violet-500/15',
    iconText: 'text-violet-600 dark:text-violet-400',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
    swatch: 'bg-violet-500',
    ring: 'ring-violet-500',
  },
  rose: {
    id: 'rose',
    label: 'Rosa',
    bar: 'bg-rose-500',
    iconBg: 'bg-rose-500/15',
    iconText: 'text-rose-600 dark:text-rose-400',
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    swatch: 'bg-rose-500',
    ring: 'ring-rose-500',
  },
  teal: {
    id: 'teal',
    label: 'Turquesa',
    bar: 'bg-teal-500',
    iconBg: 'bg-teal-500/15',
    iconText: 'text-teal-600 dark:text-teal-400',
    badge: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
    swatch: 'bg-teal-500',
    ring: 'ring-teal-500',
  },
};

export const GOAL_COLOR_LIST: readonly GoalColorToken[] = Object.values(GOAL_COLOR_TOKENS);

export interface GoalPreset {
  label: string;
  name: string;
  category: GoalCategory;
  color: GoalColor;
}

export const GOAL_PRESETS: readonly GoalPreset[] = [
  { label: 'Carro', name: 'Inicial para mi carro', category: 'vehiculo', color: 'sky' },
  { label: 'Emergencia', name: 'Fondo de emergencia', category: 'emergencia', color: 'emerald' },
  { label: 'Tecnología', name: 'Equipo / Upgrade tech', category: 'tecnologia', color: 'violet' },
  { label: 'Estudios', name: 'Certificación o carrera', category: 'educacion', color: 'amber' },
];
