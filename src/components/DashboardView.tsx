import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  calculateDashboardSnapshot,
  formatYearMonthLabel,
  shiftYearMonth,
} from '../domain/budgetCalculations';
import { calculateGoalBalance, formatMoney } from '../domain/calculations';
import type { BudgetData, YearMonth } from '../types/budget';
import {
  GOAL_COLOR_TOKENS,
  type Currency,
  type SavingsGoal,
  type SavingsTransaction,
} from '../types/savings';
import { BudgetCategoryIcon } from './BudgetCategoryIcon';
import type { QuickEntryMode } from './QuickEntryModal';

interface DashboardViewProps {
  month: YearMonth;
  currency: Currency;
  budget: BudgetData;
  goals: readonly SavingsGoal[];
  transactions: readonly SavingsTransaction[];
  onChangeMonth: (nextMonth: YearMonth) => void;
  onChangeCurrency: (nextCurrency: Currency) => void;
  onOpenQuickEntry: (mode: QuickEntryMode, categoryId?: string) => void;
  onGoToBudget: () => void;
  onGoToGoals: () => void;
}

const DONUT_RADIUS = 42;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

export function DashboardView({
  month,
  currency,
  budget,
  goals,
  transactions,
  onChangeMonth,
  onChangeCurrency,
  onOpenQuickEntry,
  onGoToBudget,
  onGoToGoals,
}: DashboardViewProps) {
  const snapshot = useMemo(
    () => calculateDashboardSnapshot(month, currency, budget, goals, transactions),
    [month, currency, budget, goals, transactions],
  );

  const { summary, spentDeltaPct, expenseSlices, dailyMargin, remainingDaysInMonth } = snapshot;

  const currencyGoalsStats = useMemo(() => {
    const active = goals.filter((g) => g.status !== 'archived' && g.currency === currency);
    let saved = 0;
    let target = 0;
    for (const g of active) {
      saved += calculateGoalBalance(g.id, transactions);
      target += g.targetAmount;
    }
    const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 1000) / 10) : 0;
    return { count: active.length, saved, target, pct };
  }, [goals, transactions, currency]);

  const isDeficit = summary.availableAmount < 0;
  const hasAnyFlow =
    summary.totalIncome > 0 ||
    summary.totalExpenses > 0 ||
    summary.assignedToGoals > 0 ||
    summary.withdrawnFromGoals > 0;

  // Compute safe, NaN-free SVG donut arc segments.
  const spentArc = hasAnyFlow ? (summary.spentSharePct / 100) * DONUT_CIRCUMFERENCE : 0;
  const goalsArc = hasAnyFlow ? (summary.goalsSharePct / 100) * DONUT_CIRCUMFERENCE : 0;
  const freeArc = hasAnyFlow ? (summary.freeSharePct / 100) * DONUT_CIRCUMFERENCE : 0;
  const usedPct = Math.min(999, Math.round(summary.spentSharePct + summary.goalsSharePct));

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftYearMonth(month, -1))}
            aria-label="Mes anterior"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-28 px-1 text-center text-xs font-bold text-slate-900 dark:text-white">
            {formatYearMonthLabel(month)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftYearMonth(month, 1))}
            aria-label="Mes siguiente"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold dark:border-slate-800 dark:bg-slate-900">
          {(['DOP', 'USD'] as const).map((curr) => (
            <button
              key={curr}
              type="button"
              onClick={() => onChangeCurrency(curr)}
              className={`rounded-lg px-3 py-1.5 transition ${
                currency === curr
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {curr === 'DOP' ? 'RD$' : 'US$'}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Donut + Available Cashflow Card */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm dark:border-slate-800/90 dark:from-slate-900 dark:to-slate-900/70">
        <div className="flex items-center gap-4">
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r={DONUT_RADIUS}
                fill="none"
                strokeWidth="11"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              {spentArc > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={DONUT_RADIUS}
                  fill="none"
                  strokeWidth="11"
                  strokeDasharray={`${spentArc} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={0}
                  strokeLinecap="butt"
                  className="stroke-rose-500 transition-all duration-500"
                />
              )}
              {goalsArc > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={DONUT_RADIUS}
                  fill="none"
                  strokeWidth="11"
                  strokeDasharray={`${goalsArc} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={-spentArc}
                  strokeLinecap="butt"
                  className="stroke-emerald-500 transition-all duration-500"
                />
              )}
              {freeArc > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={DONUT_RADIUS}
                  fill="none"
                  strokeWidth="11"
                  strokeDasharray={`${freeArc} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={-(spentArc + goalsArc)}
                  strokeLinecap="butt"
                  className="stroke-sky-500 transition-all duration-500"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              {isDeficit ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-rose-500" />
                  <span className="mt-0.5 text-[10px] font-extrabold uppercase text-rose-600 dark:text-rose-400">
                    Sobregiro
                  </span>
                </>
              ) : (
                <>
                  <span className="text-lg font-extrabold leading-none tabular-nums text-slate-900 dark:text-white">
                    {hasAnyFlow ? `${usedPct}%` : '0%'}
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    usado
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isDeficit ? 'Sobregiro del mes' : 'Dinero disponible'}
            </span>
            <p
              className={`mt-0.5 truncate text-2xl font-extrabold tabular-nums tracking-tight ${
                isDeficit
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {isDeficit ? '-' : ''}
              {formatMoney(Math.abs(summary.availableAmount), currency)}
            </p>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {dailyMargin !== null && remainingDaysInMonth !== null && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-sky-700 dark:text-sky-300">
                  {formatMoney(dailyMargin, currency)}/día ({remainingDaysInMonth}d)
                </span>
              )}

              {spentDeltaPct !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                    spentDeltaPct <= 0
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {spentDeltaPct <= 0 ? (
                    <TrendingDown className="h-3 w-3" />
                  ) : (
                    <TrendingUp className="h-3 w-3" />
                  )}
                  {spentDeltaPct > 0 ? `+${spentDeltaPct}%` : `${spentDeltaPct}%`} vs mes ant.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Legend & 3-column metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-100/80 p-2.5 text-xs dark:bg-slate-950/60">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Ingresos
            </span>
            <span className="block truncate font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatMoney(summary.totalIncome, currency)}
            </span>
          </div>

          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Gastado
            </span>
            <span className="block truncate font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
              {formatMoney(summary.totalExpenses, currency)}
            </span>
          </div>

          <div className="min-w-0 text-right">
            <span className="inline-flex items-center justify-end gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              {summary.withdrawnFromGoals > 0 ? 'De metas' : 'En metas'}
            </span>
            <span className="block truncate font-extrabold tabular-nums text-sky-600 dark:text-sky-400">
              {summary.withdrawnFromGoals > 0
                ? `+${formatMoney(summary.withdrawnFromGoals, currency)}`
                : formatMoney(summary.assignedToGoals, currency)}
            </span>
          </div>
        </div>

        {/* Quick actions */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickEntry('expense')}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white shadow-xs transition hover:bg-rose-500 active:scale-[0.98]"
          >
            <ArrowDownRight className="h-4 w-4" />
            <span>Anotar gasto</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickEntry('income')}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.98]"
          >
            <ArrowUpRight className="h-4 w-4" />
            <span>Anotar ingreso</span>
          </button>
        </div>
      </section>

      {/* Fixed vs Variable quick strip */}
      {summary.totalExpenses > 0 && (
        <section className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800/90 dark:bg-slate-900/90">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Gastos fijos
            </span>
            <p className="mt-0.5 truncate text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
              {formatMoney(summary.fixedExpenses, currency)}
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {Math.round((summary.fixedExpenses / summary.totalExpenses) * 100)}% del gasto
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800/90 dark:bg-slate-900/90">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Gastos puntuales
            </span>
            <p className="mt-0.5 truncate text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
              {formatMoney(summary.variableExpenses, currency)}
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {Math.round((summary.variableExpenses / summary.totalExpenses) * 100)}% del gasto
            </span>
          </div>
        </section>
      )}

      {/* Visual Breakdown of Expenses by Envelope */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/90 sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              ¿En qué se fue tu dinero?
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Distribución real de gastos en {formatYearMonthLabel(month)}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToBudget}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-bold text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
          >
            <span>Sobres</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {expenseSlices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aún no hay gastos registrados en {formatYearMonthLabel(month)} ({currency}).
            </p>
            <button
              type="button"
              onClick={() => onOpenQuickEntry('expense')}
              className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-500"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Registrar primer gasto</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {expenseSlices.map((slice) => {
              const token = GOAL_COLOR_TOKENS[slice.category.color];
              const isOverLimit =
                slice.limitAmount !== null && slice.spentAmount > slice.limitAmount;
              return (
                <div key={slice.category.id}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${token.iconBg} ${token.iconText}`}
                      >
                        <BudgetCategoryIcon icon={slice.category.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {slice.category.name}
                        {slice.category.isArchived ? ' (oculto)' : ''}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {formatMoney(slice.spentAmount, currency)}
                      </span>
                      <span className="ml-1.5 text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                        {slice.shareOfExpensesPct}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOverLimit ? 'bg-rose-500' : token.bar
                      }`}
                      style={{ width: `${Math.max(2, slice.shareOfExpensesPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Savings Goals Summary Card */}
      <button
        type="button"
        onClick={onGoToGoals}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-emerald-500/40 active:scale-[0.99] dark:border-slate-800/90 dark:bg-slate-900/90"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Target className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white">
              Metas de ahorro ({currency === 'DOP' ? 'RD$' : 'US$'})
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {currencyGoalsStats.count === 0
                ? 'Crea una meta y ahorra desde tu presupuesto'
                : `${currencyGoalsStats.count} ${currencyGoalsStats.count === 1 ? 'meta activa' : 'metas activas'} · ${formatMoney(currencyGoalsStats.saved, currency)} (${currencyGoalsStats.pct}%)`}
            </p>
          </div>
        </div>
        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
      </button>
    </div>
  );
}
