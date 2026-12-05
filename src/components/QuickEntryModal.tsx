import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, FileText, Repeat, Wallet, X } from 'lucide-react';
import {
  formatMoney,
  getTodayDateString,
  validateAmountInput,
} from '../domain/calculations';
import type {
  ExpenseInput,
  IncomeInput,
  TransactionInput,
} from '../hooks/useSavingsStore';
import type { ExpenseCategory, YearMonth } from '../types/budget';
import {
  GOAL_COLOR_TOKENS,
  type Currency,
  type GoalStatus,
  type SavingsGoal,
} from '../types/savings';
import { BudgetCategoryIcon } from './BudgetCategoryIcon';
import { NumericKeypad } from './NumericKeypad';

export type QuickEntryMode = 'expense' | 'income' | 'goal';

interface QuickEntryModalProps {
  isOpen: boolean;
  initialMode: QuickEntryMode;
  defaultCurrency: Currency;
  defaultCategoryId?: string;
  defaultGoalId?: string;
  activePeriodMonth: YearMonth;
  categories: readonly ExpenseCategory[];
  goals: readonly SavingsGoal[];
  onClose: () => void;
  onAddExpense: (input: ExpenseInput) => void;
  onAddIncome: (input: IncomeInput) => void;
  onAddGoalDeposit: (
    input: TransactionInput,
  ) => { ok: true; newStatus: GoalStatus; txId: string } | { ok: false; error: string };
}

const INCOME_PRESETS = ['Quincena', 'Trabajo FIXZ', 'Bono / Extra', 'Venta'];

export function QuickEntryModal({
  isOpen,
  initialMode,
  defaultCurrency,
  defaultCategoryId,
  defaultGoalId,
  activePeriodMonth,
  categories,
  goals,
  onClose,
  onAddExpense,
  onAddIncome,
  onAddGoalDeposit,
}: QuickEntryModalProps) {
  const activeGoals = goals.filter((g) => g.status !== 'archived');
  const activeCategories = categories.filter((c) => !c.isArchived);

  const [mode, setMode] = useState<QuickEntryMode>(initialMode);
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [amountRaw, setAmountRaw] = useState('');
  const [categoryId, setCategoryId] = useState(
    defaultCategoryId ?? activeCategories[0]?.id ?? 'alimentacion',
  );
  const [incomeName, setIncomeName] = useState('Quincena');
  const [goalId, setGoalId] = useState(defaultGoalId ?? activeGoals[0]?.id ?? '');
  const [isFixed, setIsFixed] = useState(false);
  const [linkToBudget, setLinkToBudget] = useState(true);
  const [date, setDate] = useState(getTodayDateString());
  const [note, setNote] = useState('');
  const [showMetaInputs, setShowMetaInputs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setCurrency(defaultCurrency);
    setAmountRaw('');
    setCategoryId(defaultCategoryId ?? activeCategories[0]?.id ?? 'alimentacion');
    setIncomeName('Quincena');
    setGoalId(defaultGoalId ?? activeGoals[0]?.id ?? '');
    setIsFixed(false);
    setLinkToBudget(true);
    const today = getTodayDateString();
    setDate(today.startsWith(activePeriodMonth) ? today : `${activePeriodMonth}-01`);
    setNote('');
    setShowMetaInputs(false);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialMode, defaultCurrency, defaultCategoryId, defaultGoalId, activePeriodMonth]);

  if (!isOpen) return null;

  const selectedGoal = activeGoals.find((g) => g.id === goalId) ?? activeGoals[0] ?? null;
  const effectiveCurrency: Currency =
    mode === 'goal' && selectedGoal ? selectedGoal.currency : currency;

  const quickChips =
    effectiveCurrency === 'DOP' ? [200, 500, 1000, 2500] : [10, 25, 50, 100];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateAmountInput(amountRaw);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    if (mode === 'expense') {
      onAddExpense({
        categoryId,
        amount: parsed.value,
        currency: effectiveCurrency,
        date,
        periodMonth: activePeriodMonth,
        isFixed,
        note: note.trim() || undefined,
      });
      onClose();
      return;
    }

    if (mode === 'income') {
      const cleanName = incomeName.trim() || 'Ingreso';
      onAddIncome({
        name: cleanName,
        amount: parsed.value,
        currency: effectiveCurrency,
        date,
        periodMonth: activePeriodMonth,
        isFixed,
        note: note.trim() || undefined,
      });
      onClose();
      return;
    }

    if (!selectedGoal) {
      setError('Primero crea una meta activa en la pestaña Metas.');
      return;
    }

    const res = onAddGoalDeposit({
      goalId: selectedGoal.id,
      type: 'deposit',
      amount: parsed.value,
      date,
      note: note.trim() || undefined,
      budgetPeriodMonth: linkToBudget ? activePeriodMonth : undefined,
    });

    if (!res.ok) {
      setError(res.error);
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Registro rápido"
      onClick={onClose}
    >
      <div
        className="max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white px-4 pb-5 pt-3 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-3 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'expense', label: 'Gasto', activeClass: 'bg-rose-600 text-white' },
                { id: 'income', label: 'Ingreso', activeClass: 'bg-emerald-600 text-white' },
                { id: 'goal', label: 'A Meta', activeClass: 'bg-sky-600 text-white' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  mode === tab.id
                    ? `${tab.activeClass} shadow-xs`
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          {/* Amount Display + Currency Switch */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Monto ({effectiveCurrency === 'DOP' ? 'Pesos' : 'Dólares'})
              </span>
              <p className="truncate text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {effectiveCurrency === 'DOP' ? 'RD$ ' : 'US$ '}
                {amountRaw || '0'}
              </p>
            </div>

            {mode !== 'goal' && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-900">
                {(['DOP', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setCurrency(curr)}
                    className={`rounded-md px-2 py-1 transition ${
                      currency === curr
                        ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {curr === 'DOP' ? 'RD$' : 'US$'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Amount Chips */}
          <div className="flex flex-wrap gap-1.5">
            {quickChips.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAmountRaw(String(preset));
                  setError(null);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700 transition active:scale-95 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200"
              >
                +{formatMoney(preset, effectiveCurrency)}
              </button>
            ))}
          </div>

          {/* Contextual Target Selector */}
          {mode === 'expense' && (
            <div className="grid grid-cols-4 gap-1.5">
              {activeCategories.map((cat) => {
                const selected = cat.id === categoryId;
                const token = GOAL_COLOR_TOKENS[cat.color];
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-1.5 text-[11px] font-semibold transition ${
                      selected
                        ? `border-emerald-500 ${token.iconBg} text-slate-900 dark:text-white`
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400'
                    }`}
                  >
                    <BudgetCategoryIcon icon={cat.icon} className={`h-4 w-4 ${token.iconText}`} />
                    <span className="w-full truncate text-center">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {mode === 'income' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {INCOME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setIncomeName(preset)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      incomeName === preset
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={incomeName}
                onChange={(e) => setIncomeName(e.target.value)}
                placeholder="Fuente del ingreso (ej. Quincena, FIXZ...)"
                maxLength={60}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}

          {mode === 'goal' && (
            <div>
              {activeGoals.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No tienes metas activas. Crea una en la pestaña Metas.
                </p>
              ) : (
                <select
                  aria-label="Seleccionar meta"
                  value={selectedGoal?.id ?? ''}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {activeGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.currency})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Compact Metadata Micro-Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {mode !== 'goal' ? (
              <button
                type="button"
                onClick={() => setIsFixed((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  isFixed
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400'
                }`}
              >
                <Repeat className="h-3 w-3" />
                <span>{isFixed ? 'Fijo mensual' : 'Puntual'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setLinkToBudget((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  linkToBudget
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400'
                }`}
              >
                <Wallet className="h-3 w-3" />
                <span>
                  {linkToBudget ? `Del presupuesto (${activePeriodMonth})` : 'Ahorro externo'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowMetaInputs((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400"
            >
              <Calendar className="h-3 w-3" />
              <span>{date}</span>
              <FileText className="ml-1 h-3 w-3" />
              <span>{note ? 'Con nota' : '+ Nota'}</span>
            </button>
          </div>

          {showMetaInputs && (
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/60 sm:grid-cols-2">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota opcional..."
                maxLength={100}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          {/* Custom In-App Numeric Keypad */}
          <NumericKeypad
            value={amountRaw}
            currency={effectiveCurrency}
            onChange={(val) => {
              setAmountRaw(val);
              setError(null);
            }}
          />

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            className={`min-h-11 w-full rounded-xl px-4 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] ${
              mode === 'expense'
                ? 'bg-rose-600 hover:bg-rose-500'
                : mode === 'income'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-sky-600 hover:bg-sky-500'
            }`}
          >
            {mode === 'expense'
              ? 'Guardar gasto'
              : mode === 'income'
                ? 'Guardar ingreso'
                : 'Abonar a meta'}
          </button>
        </form>
      </div>
    </div>
  );
}
