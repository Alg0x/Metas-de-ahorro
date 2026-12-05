import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  Repeat,
  SlidersHorizontal,
  Target,
  Trash2,
} from 'lucide-react';
import {
  calculatePeriodSummary,
  canCloneFromMonth,
  formatYearMonthLabel,
  shiftYearMonth,
} from '../domain/budgetCalculations';
import { formatMoney, formatShortDate, validateAmountInput } from '../domain/calculations';
import type { BudgetData, YearMonth } from '../types/budget';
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
  onSetCategoryLimit: (
    month: YearMonth,
    categoryId: string,
    currency: Currency,
    limitAmount: number | null,
  ) => void;
  onCloneMonth: (fromMonth: YearMonth, toMonth: YearMonth) => void;
  onDeleteIncome: (incomeId: string) => void;
  onDeleteExpense: (expenseId: string) => void;
  onDeleteGoalTx: (txId: string) => void;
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
  onSetCategoryLimit,
  onCloneMonth,
  onDeleteIncome,
  onDeleteExpense,
  onDeleteGoalTx,
}: BudgetViewProps) {
  const [editingLimitCatId, setEditingLimitCatId] = useState<string | null>(null);
  const [limitRaw, setLimitRaw] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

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

    type FeedItem = {
      key: string;
      id: string;
      kind: 'income' | 'expense' | 'goal';
      title: string;
      subtitle: string;
      amount: number;
      date: string;
      createdAt: string;
      isFixed?: boolean;
    };

    const list: FeedItem[] = [];

    for (const inc of budget.incomes) {
      if (inc.periodMonth !== month || inc.currency !== currency) continue;
      list.push({
        key: `inc-${inc.id}`,
        id: inc.id,
        kind: 'income',
        title: inc.name,
        subtitle: inc.note ? `Ingreso · ${inc.note}` : 'Ingreso',
        amount: inc.amount,
        date: inc.date,
        createdAt: inc.createdAt,
        isFixed: inc.isFixed,
      });
    }

    for (const exp of budget.expenses) {
      if (exp.periodMonth !== month || exp.currency !== currency) continue;
      const catName = catMap.get(exp.categoryId) ?? 'Gasto';
      list.push({
        key: `exp-${exp.id}`,
        id: exp.id,
        kind: 'expense',
        title: exp.note || catName,
        subtitle: exp.note ? `${catName} · ${formatShortDate(exp.date)}` : formatShortDate(exp.date),
        amount: exp.amount,
        date: exp.date,
        createdAt: exp.createdAt,
        isFixed: exp.isFixed,
      });
    }

    for (const tx of transactions) {
      if (tx.budgetPeriodMonth !== month) continue;
      const g = goalMap.get(tx.goalId);
      if (!g || g.currency !== currency) continue;
      list.push({
        key: `tx-${tx.id}`,
        id: tx.id,
        kind: 'goal',
        title: `Meta: ${g.name}`,
        subtitle: `${tx.type === 'deposit' ? 'Abono' : 'Retiro'} · ${formatShortDate(tx.date)}`,
        amount: tx.amount,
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

  const startEditingLimit = (catId: string, currentLimit: number | null) => {
    setEditingLimitCatId(catId);
    setLimitRaw(currentLimit ? String(currentLimit) : '');
  };

  const saveLimit = (catId: string) => {
    if (!limitRaw.trim()) {
      onSetCategoryLimit(month, catId, currency, null);
      setEditingLimitCatId(null);
      return;
    }
    const parsed = validateAmountInput(limitRaw);
    if (parsed.ok) {
      onSetCategoryLimit(month, catId, currency, parsed.value);
      setEditingLimitCatId(null);
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Period + Currency Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftYearMonth(month, -1))}
            aria-label="Mes anterior"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-32 px-2 text-center text-xs font-bold text-slate-900 dark:text-white">
            {formatYearMonthLabel(month)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftYearMonth(month, 1))}
            aria-label="Mes siguiente"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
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
              className={`rounded-lg px-2.5 py-1 transition ${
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

      {/* 1-Tap Clone Previous Month Banner */}
      {showCloneBanner && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
          <p className="text-xs font-medium text-emerald-800 dark:text-emerald-200">
            ¿Traer tus ingresos/gastos fijos y topes de{' '}
            <strong>{formatYearMonthLabel(prevMonth)}</strong>?
          </p>
          <button
            type="button"
            onClick={() => onCloneMonth(prevMonth, month)}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 active:scale-95"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Clonar</span>
          </button>
        </div>
      )}

      {/* Hero Cash-Flow Card */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm dark:border-slate-800/90 dark:from-slate-900 dark:to-slate-900/70">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Libre para gastar
            </span>
            <p
              className={`mt-0.5 text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl ${
                summary.availableAmount < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {summary.availableAmount < 0 ? '-' : ''}
              {formatMoney(Math.abs(summary.availableAmount), currency)}
            </p>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onOpenQuickEntry('income')}
              className="inline-flex h-8 items-center gap-1 rounded-xl bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ingreso</span>
            </button>

            {hasActiveCurrencyGoals && (
              <button
                type="button"
                onClick={() => onOpenQuickEntry('goal')}
                className="inline-flex h-8 items-center gap-1 rounded-xl bg-sky-500/15 px-2.5 text-xs font-bold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-300"
              >
                <Target className="h-3.5 w-3.5" />
                <span>A meta</span>
              </button>
            )}
          </div>
        </div>

        {/* Segmented Progress Bar (Spent / Goals / Free) */}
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
          <div>
            <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Ingresos
            </span>
            <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatMoney(summary.totalIncome, currency)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Gastado
            </span>
            <span className="font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {formatMoney(summary.totalExpenses, currency)}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
              En metas
            </span>
            <span className="font-bold tabular-nums text-sky-600 dark:text-sky-400">
              {formatMoney(summary.assignedToGoals, currency)}
            </span>
          </div>
        </div>
      </section>

      {/* Envelopes / Categories Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/90 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Sobres de gasto
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Toca un sobre para anotar gasto, o el icono de ajuste para fijar tope mensual
            </p>
          </div>
          {summary.totalBudgetedLimits > 0 && (
            <span className="text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
              Topes: {formatMoney(summary.totalBudgetedLimits, currency)}
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {summary.categories.map((item) => {
            const token = GOAL_COLOR_TOKENS[item.category.color];
            const isEditing = editingLimitCatId === item.category.id;

            const barColor =
              item.health === 'exceeded'
                ? 'bg-rose-500'
                : item.health === 'warning'
                  ? 'bg-amber-500'
                  : item.health === 'safe'
                    ? 'bg-emerald-500'
                    : token.bar;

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
                          {item.limitAmount !== null && (
                            <span className="font-normal text-slate-400 dark:text-slate-500">
                              {' '}
                              / {formatMoney(item.limitAmount, currency)}
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${item.barPercentage}%` }}
                        />
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      isEditing
                        ? setEditingLimitCatId(null)
                        : startEditingLimit(item.category.id, item.limitAmount)
                    }
                    title="Fijar tope mensual"
                    aria-label={`Fijar tope de ${item.category.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </button>
                </div>

                {isEditing && (
                  <div className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 p-2 dark:bg-slate-950/70">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={limitRaw}
                      onChange={(e) => setLimitRaw(e.target.value)}
                      placeholder={`Tope mensual (${currency}) o vacío para quitar`}
                      autoFocus
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => saveLimit(item.category.id)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      Guardar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Period Activity */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800/90 dark:bg-slate-900/90 sm:p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Movimientos del mes
          </h2>
          <span className="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">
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
              return (
                <li key={item.key} className="py-2.5 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          item.kind === 'income'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : item.kind === 'goal'
                              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {item.kind === 'income' ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : item.kind === 'goal' ? (
                          <Target className="h-4 w-4" />
                        ) : (
                          <ArrowDownLeft className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-xs font-bold text-slate-900 dark:text-white">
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
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          item.kind === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.kind === 'goal'
                              ? 'text-sky-600 dark:text-sky-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {item.kind === 'income' ? '+' : '-'}
                        {formatMoney(item.amount, currency)}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteKey(confirming ? null : item.key)
                        }
                        aria-label="Borrar movimiento"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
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
                        className="rounded-lg px-2 py-1 font-semibold text-slate-600 dark:text-slate-300"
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
                        className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white"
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
