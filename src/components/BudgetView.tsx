import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Repeat,
  Target,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  calculatePeriodSummary,
  canCloneFromMonth,
  formatYearMonthLabel,
  shiftYearMonth,
} from '../domain/budgetCalculations';
import { formatMoney, formatShortDate } from '../domain/calculations';
import type { BudgetData, ExpenseCategory, YearMonth } from '../types/budget';
import {
  GOAL_COLOR_TOKENS,
  type Currency,
  type SavingsGoal,
  type SavingsTransaction,
} from '../types/savings';
import { BudgetCategoryIcon } from './BudgetCategoryIcon';
import type { QuickEntryMode } from './QuickEntryModal';

interface BudgetViewProps {
  month: YearMonth;
  currency: Currency;
  budget: BudgetData;
  goals: readonly SavingsGoal[];
  transactions: readonly SavingsTransaction[];
  onChangeMonth: (nextMonth: YearMonth) => void;
  onChangeCurrency: (nextCurrency: Currency) => void;
  onOpenQuickEntry: (mode: QuickEntryMode, categoryId?: string) => void;
  onEditEntry: (kind: 'income' | 'expense', id: string) => void;
  onEditGoalTx: (txId: string) => void;
  onCreateEnvelope: () => void;
  onEditEnvelope: (category: ExpenseCategory, currentLimit: number | null) => void;
  onCloneMonth: (fromMonth: YearMonth, toMonth: YearMonth) => void;
  onDeleteIncome: (incomeId: string) => void;
  onDeleteExpense: (expenseId: string) => void;
  onDeleteGoalTx: (txId: string) => void;
}

type FeedKind = 'income' | 'expense' | 'goal';

interface FeedItem {
  key: string;
  id: string;
  kind: FeedKind;
  title: string;
  subtitle: string;
  amount: number;
  /** True when the entry adds money to the month's cash (income or a goal withdrawal). */
  isInflow: boolean;
  date: string;
  createdAt: string;
  isFixed?: boolean;
}

export function BudgetView({
  month,
  currency,
  budget,
  goals,
  transactions,
  onChangeMonth,
  onChangeCurrency,
  onOpenQuickEntry,
  onEditEntry,
  onEditGoalTx,
  onCreateEnvelope,
  onEditEnvelope,
  onCloneMonth,
  onDeleteIncome,
  onDeleteExpense,
  onDeleteGoalTx,
}: BudgetViewProps) {
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDeleteKey(null);
  }, [month, currency]);

  const summary = useMemo(
    () => calculatePeriodSummary(month, currency, budget, goals, transactions),
    [month, currency, budget, goals, transactions],
  );

  const prevMonth = useMemo(() => shiftYearMonth(month, -1), [month]);
  const showCloneBanner = useMemo(
    () => canCloneFromMonth(prevMonth, month, budget),
    [prevMonth, month, budget],
  );

  const hasActiveCurrencyGoals = useMemo(
    () => goals.some((g) => g.status !== 'archived' && g.currency === currency),
    [goals, currency],
  );

  const recentFeed = useMemo(() => {
    const catMap = new Map(budget.categories.map((c) => [c.id, c.name]));
    const goalMap = new Map(goals.map((g) => [g.id, g]));
    const list: FeedItem[] = [];

    for (const inc of budget.incomes) {
      if (inc.periodMonth !== month || inc.currency !== currency) continue;
      list.push({
        key: `inc-${inc.id}`,
        id: inc.id,
        kind: 'income',
        title: inc.name,
        subtitle: inc.note
          ? `Ingreso · ${formatShortDate(inc.date)} · ${inc.note}`
          : `Ingreso · ${formatShortDate(inc.date)}`,
        amount: inc.amount,
        isInflow: true,
        date: inc.date,
        createdAt: inc.createdAt,
        isFixed: inc.isFixed,
      });
    }

    for (const exp of budget.expenses) {
      if (exp.periodMonth !== month || exp.currency !== currency) continue;
      const catName = catMap.get(exp.categoryId) ?? 'Gasto';
      const displayTitle = exp.concept || exp.note || catName;
      const displaySubtitle =
        exp.concept && exp.note
          ? `${catName} · ${exp.note} · ${formatShortDate(exp.date)}`
          : exp.concept || exp.note
            ? `${catName} · ${formatShortDate(exp.date)}`
            : formatShortDate(exp.date);
      list.push({
        key: `exp-${exp.id}`,
        id: exp.id,
        kind: 'expense',
        title: displayTitle,
        subtitle: displaySubtitle,
        amount: exp.amount,
        isInflow: false,
        date: exp.date,
        createdAt: exp.createdAt,
        isFixed: exp.isFixed,
      });
    }

    for (const tx of transactions) {
      if (tx.budgetPeriodMonth !== month) continue;
      const g = goalMap.get(tx.goalId);
      if (!g || g.currency !== currency) continue;
      const isWithdrawal = tx.type === 'withdrawal';
      list.push({
        key: `tx-${tx.id}`,
        id: tx.id,
        kind: 'goal',
        title: `Meta: ${g.name}`,
        subtitle: `${isWithdrawal ? 'Retiro (vuelve a libre)' : 'Abono'} · ${formatShortDate(tx.date)}`,
        amount: tx.amount,
        isInflow: isWithdrawal,
        date: tx.date,
        createdAt: tx.createdAt,
      });
    }

    list.sort((a, b) => {
      const d = b.date.localeCompare(a.date);
      if (d !== 0) return d;
      return b.createdAt.localeCompare(a.createdAt);
    });

    return list;
  }, [month, currency, budget, goals, transactions]);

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

      {showCloneBanner && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-200">
            ¿Traer los fijos y topes que faltan de <strong>{formatYearMonthLabel(prevMonth)}</strong>?
          </p>
          <button
            type="button"
            onClick={() => onCloneMonth(prevMonth, month)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 active:scale-95"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Clonar</span>
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm dark:border-slate-800/90 dark:from-slate-900 dark:to-slate-900/70">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Libre para gastar
            </span>
            <p
              className={`mt-0.5 truncate text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl ${
                summary.availableAmount < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {summary.availableAmount < 0 ? '-' : ''}
              {formatMoney(Math.abs(summary.availableAmount), currency)}
            </p>
          </div>

          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={() => onOpenQuickEntry('income')}
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ingreso</span>
            </button>

            {hasActiveCurrencyGoals && (
              <button
                type="button"
                onClick={() => onOpenQuickEntry('goal')}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-sky-500/15 px-2.5 text-xs font-bold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-300"
              >
                <Target className="h-3.5 w-3.5" />
                <span>A meta</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
          {summary.spentSharePct > 0 && (
            <div
              className="h-full bg-rose-500 transition-all duration-500"
              style={{ width: `${summary.spentSharePct}%` }}
              title={`Gastado: ${summary.spentSharePct}%`}
            />
          )}
          {summary.goalsSharePct > 0 && (
            <div
              className="h-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${summary.goalsSharePct}%` }}
              title={`Ahorrado en metas: ${summary.goalsSharePct}%`}
            />
          )}
          {summary.freeSharePct > 0 && (
            <div
              className="h-full bg-sky-500/70 transition-all duration-500"
              style={{ width: `${summary.freeSharePct}%` }}
              title={`Libre: ${summary.freeSharePct}%`}
            />
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-100/70 p-2.5 text-xs dark:bg-slate-950/60">
          <div className="min-w-0">
            <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Ingresos
            </span>
            <span className="block truncate font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatMoney(summary.totalIncome, currency)}
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Gastado
            </span>
            <span className="block truncate font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {formatMoney(summary.totalExpenses, currency)}
            </span>
          </div>
          <div className="min-w-0 text-right">
            <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
              {summary.withdrawnFromGoals > 0 ? 'De metas' : 'En metas'}
            </span>
            <span className="block truncate font-bold tabular-nums text-sky-600 dark:text-sky-400">
              {summary.withdrawnFromGoals > 0
                ? `+${formatMoney(summary.withdrawnFromGoals, currency)}`
                : formatMoney(summary.assignedToGoals, currency)}
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/90 sm:p-4">
        <div className="mb-2.5 flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Sobres de gasto
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Toca un sobre para anotar un gasto; el lápiz edita, fija tope o quita el sobre.
            </p>
            {summary.totalBudgetedLimits > 0 && (
              <span className="mt-1 inline-block text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                Topes del mes: {formatMoney(summary.totalBudgetedLimits, currency)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onCreateEnvelope}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/25 active:scale-95 dark:text-emerald-300"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Sobre</span>
          </button>
        </div>

        {summary.categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No tienes sobres de gasto activos. Crea los tuyos (Vivienda, Comida, Ocio...) a tu
              medida.
            </p>
            <button
              type="button"
              onClick={onCreateEnvelope}
              className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Crear mi primer sobre</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {summary.categories.map((item) => {
              const token = GOAL_COLOR_TOKENS[item.category.color];
              const unbudgeted = item.health === 'unbudgeted';

              const barColor =
                item.health === 'exceeded'
                  ? 'bg-rose-500'
                  : item.health === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';

              return (
                <div key={item.category.id} className="py-2.5 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenQuickEntry('expense', item.category.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${token.iconBg} ${token.iconText}`}
                      >
                        <BudgetCategoryIcon icon={item.category.icon} className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                            {item.category.name}
                          </span>
                          <span className="shrink-0 text-xs font-bold tabular-nums text-slate-800 dark:text-slate-200">
                            {formatMoney(item.spentAmount, currency)}
                            {item.limitAmount !== null ? (
                              <span className="font-normal text-slate-500 dark:text-slate-400">
                                {' '}
                                / {formatMoney(item.limitAmount, currency)}
                              </span>
                            ) : item.spentAmount > 0 ? (
                              <span className="font-normal text-slate-500 dark:text-slate-400">
                                {' '}
                                · sin tope
                              </span>
                            ) : null}
                          </span>
                        </div>

                        {item.category.note && (
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {item.category.note}
                          </p>
                        )}

                        {!unbudgeted && (
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                              style={{ width: `${item.barPercentage}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditEnvelope(item.category, item.limitAmount)}
                      title="Editar sobre o tope"
                      aria-label={`Editar sobre ${item.category.name}`}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/90 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Movimientos del mes
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Toca cualquier fila o el lápiz para modificarlo.
            </p>
          </div>
          <span className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
            {recentFeed.length} {recentFeed.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        {recentFeed.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Aún no hay movimientos en {formatYearMonthLabel(month)} ({currency}). Toca{' '}
            <strong>+ Ingreso</strong> o el botón central <strong>(+)</strong> para empezar.
          </p>
        ) : (
          <ul className="mt-2.5 divide-y divide-slate-100 dark:divide-slate-800/80">
            {recentFeed.map((item) => {
              const confirming = confirmDeleteKey === item.key;
              const triggerEdit = () => {
                if (item.kind === 'goal') onEditGoalTx(item.id);
                else onEditEntry(item.kind, item.id);
              };
              const tone =
                item.kind === 'goal'
                  ? item.isInflow
                    ? 'emerald'
                    : 'sky'
                  : item.isInflow
                    ? 'emerald'
                    : 'rose';
              const toneBox =
                tone === 'emerald'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : tone === 'sky'
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400';
              const toneText =
                tone === 'emerald'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : tone === 'sky'
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-rose-600 dark:text-rose-400';

              const rowBody = (
                <>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${toneBox}`}
                  >
                    {item.kind === 'goal' ? (
                      item.isInflow ? (
                        <Undo2 className="h-4 w-4" />
                      ) : (
                        <Target className="h-4 w-4" />
                      )
                    ) : item.isInflow ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 text-left">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                      <span className="truncate">{item.title}</span>
                      {item.isFixed && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Repeat className="h-2.5 w-2.5" />
                          Fijo
                        </span>
                      )}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                  </div>
                </>
              );

              return (
                <li key={item.key} className="py-2.5 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={triggerEdit}
                      aria-label={`Editar ${item.title}`}
                      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-0.5 text-left transition active:bg-slate-100 dark:active:bg-slate-800/70"
                    >
                      {rowBody}
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className={`mr-0.5 text-xs font-bold tabular-nums ${toneText}`}>
                        {item.isInflow ? '+' : '-'}
                        {formatMoney(item.amount, currency)}
                      </span>

                      <button
                        type="button"
                        onClick={triggerEdit}
                        title="Modificar movimiento"
                        aria-label={`Modificar ${item.title}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(confirming ? null : item.key)}
                        title="Borrar movimiento"
                        aria-label="Borrar movimiento"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {confirming && (
                    <div className="mt-2 flex items-center justify-end gap-2 rounded-xl bg-rose-500/10 px-3 py-1.5 text-xs">
                      <span className="mr-auto font-medium text-rose-700 dark:text-rose-200">
                        ¿Eliminar registro?
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="rounded-lg px-2.5 py-1.5 font-semibold text-slate-600 dark:text-slate-300"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.kind === 'income') onDeleteIncome(item.id);
                          else if (item.kind === 'expense') onDeleteExpense(item.id);
                          else onDeleteGoalTx(item.id);
                          setConfirmDeleteKey(null);
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1.5 font-semibold text-white"
                      >
                        Sí, borrar
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
