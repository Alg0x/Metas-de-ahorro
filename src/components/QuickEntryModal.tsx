import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calendar, FileText, Repeat, Wallet, X } from 'lucide-react';
import {
  deriveYearMonthFromDate,
  getRecentConceptsForCategory,
} from '../domain/budgetCalculations';
import {
  formatMoney,
  getTodayDateString,
  roundCurrency,
  validateAmountInput,
} from '../domain/calculations';
import type {
  AddTransactionResult,
  ExpenseInput,
  IncomeInput,
  TransactionInput,
} from '../hooks/useSavingsStore';
import type { ExpenseCategory, ExpenseEntry, IncomeSource, YearMonth } from '../types/budget';
import { GOAL_COLOR_TOKENS, type Currency, type SavingsGoal } from '../types/savings';
import { BudgetCategoryIcon } from './BudgetCategoryIcon';
import { NumericKeypad } from './NumericKeypad';

export type QuickEntryMode = 'expense' | 'income' | 'goal';

export type EditingEntry =
  | { kind: 'expense'; entry: ExpenseEntry }
  | { kind: 'income'; entry: IncomeSource };

interface QuickEntryModalProps {
  isOpen: boolean;
  initialMode: QuickEntryMode;
  editing: EditingEntry | null;
  defaultCurrency: Currency;
  defaultCategoryId?: string;
  defaultGoalId?: string;
  activePeriodMonth: YearMonth;
  categories: readonly ExpenseCategory[];
  expenses: readonly ExpenseEntry[];
  goals: readonly SavingsGoal[];
  onClose: () => void;
  onAddExpense: (input: ExpenseInput) => void;
  onAddIncome: (input: IncomeInput) => void;
  onUpdateExpense: (id: string, input: ExpenseInput) => void;
  onUpdateIncome: (id: string, input: IncomeInput) => void;
  onAddGoalDeposit: (input: TransactionInput) => AddTransactionResult;
}

const INCOME_PRESETS = ['Sueldo', 'Quincena', 'Freelance', 'Negocio', 'Bono / Extra', 'Venta'];

/** Formats the raw keypad string with thousands separators while typing (keeps trailing '.'). */
function formatRawAmount(raw: string): string {
  if (!raw) return '0';
  const [intPart, decPart] = raw.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart === undefined ? withCommas : `${withCommas}.${decPart}`;
}

export function QuickEntryModal({
  isOpen,
  initialMode,
  editing,
  defaultCurrency,
  defaultCategoryId,
  defaultGoalId,
  activePeriodMonth,
  categories,
  expenses,
  goals,
  onClose,
  onAddExpense,
  onAddIncome,
  onUpdateExpense,
  onUpdateIncome,
  onAddGoalDeposit,
}: QuickEntryModalProps) {
  const activeGoals = goals.filter((g) => g.status !== 'archived');
  const activeCategories = categories.filter((c) => !c.isArchived);
  const editingExpenseCatId = editing?.kind === 'expense' ? editing.entry.categoryId : null;
  const selectableCategories =
    editingExpenseCatId && !activeCategories.some((c) => c.id === editingExpenseCatId)
      ? [
          ...activeCategories,
          ...categories.filter((c) => c.id === editingExpenseCatId),
        ]
      : activeCategories;

  const [mode, setMode] = useState<QuickEntryMode>(initialMode);
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [amountRaw, setAmountRaw] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [concept, setConcept] = useState('');
  const [incomeName, setIncomeName] = useState('Sueldo');
  const [goalId, setGoalId] = useState('');
  const [isFixed, setIsFixed] = useState(false);
  const [linkToBudget, setLinkToBudget] = useState(true);
  const [date, setDate] = useState(getTodayDateString());
  const [note, setNote] = useState('');
  const [showMetaInputs, setShowMetaInputs] = useState(false);
  const [textFocused, setTextFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setTextFocused(false);

    if (editing) {
      const e = editing.entry;
      setMode(editing.kind);
      setCurrency(e.currency);
      setAmountRaw(String(e.amount));
      setIsFixed(Boolean(e.isFixed));
      setDate(e.date);
      setNote(e.note ?? '');
      setShowMetaInputs(true);
      if (editing.kind === 'expense') {
        setCategoryId(editing.entry.categoryId);
        setConcept(editing.entry.concept ?? '');
      } else {
        setIncomeName(editing.entry.name);
        setConcept('');
      }
      return;
    }

    setMode(initialMode);
    setCurrency(defaultCurrency);
    setAmountRaw('');
    setCategoryId(defaultCategoryId ?? activeCategories[0]?.id ?? '');
    setConcept('');
    setIncomeName('Sueldo');
    const matchingGoal = activeGoals.find((g) => g.currency === defaultCurrency);
    setGoalId(defaultGoalId ?? matchingGoal?.id ?? activeGoals[0]?.id ?? '');
    setIsFixed(false);
    setLinkToBudget(true);
    const today = getTodayDateString();
    setDate(today.startsWith(activePeriodMonth) ? today : `${activePeriodMonth}-01`);
    setNote('');
    setShowMetaInputs(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialMode, editing, defaultCurrency, defaultCategoryId, defaultGoalId, activePeriodMonth]);

  const recentConcepts = useMemo(
    () => (mode === 'expense' && categoryId ? getRecentConceptsForCategory(expenses, categoryId, 4) : []),
    [mode, categoryId, expenses],
  );

  if (!isOpen) return null;

  const isEditing = editing !== null;
  const selectedGoal = activeGoals.find((g) => g.id === goalId) ?? activeGoals[0] ?? null;
  const effectiveCurrency: Currency =
    mode === 'goal' && selectedGoal ? selectedGoal.currency : currency;
  const effectivePeriod = deriveYearMonthFromDate(date, activePeriodMonth);
  const quickChips = effectiveCurrency === 'DOP' ? [200, 500, 1000, 2500] : [10, 25, 50, 100];

  const addChip = (preset: number) => {
    const base = Number(amountRaw) || 0;
    setAmountRaw(String(roundCurrency(base + preset)));
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateAmountInput(amountRaw);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    const cleanNote = note.trim() || undefined;

    if (mode === 'expense') {
      if (!categoryId) {
        setError('Elige un sobre de gasto.');
        return;
      }
      const input: ExpenseInput = {
        categoryId,
        concept: concept.trim() || undefined,
        amount: parsed.value,
        currency: effectiveCurrency,
        date,
        periodMonth: effectivePeriod,
        isFixed,
        note: cleanNote,
      };
      if (editing?.kind === 'expense') onUpdateExpense(editing.entry.id, input);
      else onAddExpense(input);
      onClose();
      return;
    }

    if (mode === 'income') {
      const input: IncomeInput = {
        name: incomeName.trim() || 'Ingreso',
        amount: parsed.value,
        currency: effectiveCurrency,
        date,
        periodMonth: effectivePeriod,
        isFixed,
        note: cleanNote,
      };
      if (editing?.kind === 'income') onUpdateIncome(editing.entry.id, input);
      else onAddIncome(input);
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
      note: cleanNote,
      budgetPeriodMonth: linkToBudget ? effectivePeriod : undefined,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onClose();
  };

  const tabs = [
    { id: 'expense', label: 'Gasto', activeClass: 'bg-rose-600 text-white' },
    { id: 'income', label: 'Ingreso', activeClass: 'bg-emerald-600 text-white' },
    { id: 'goal', label: 'A Meta', activeClass: 'bg-sky-600 text-white' },
  ] as const;
  const visibleTabs = isEditing ? tabs.filter((t) => t.id === mode) : tabs;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Editar registro' : 'Registro rápido'}
      onClick={onClose}
    >
      <div
        className="max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <div
            className={`grid flex-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800 ${
              visibleTabs.length === 1 ? 'grid-cols-1' : 'grid-cols-3'
            }`}
          >
            {visibleTabs.map((tab) => (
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
                {isEditing ? `Editar ${tab.label.toLowerCase()}` : tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 space-y-3">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Monto ({effectiveCurrency === 'DOP' ? 'Pesos' : 'Dólares'})
              </span>
              <p className="truncate text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {effectiveCurrency === 'DOP' ? 'RD$ ' : 'US$ '}
                {formatRawAmount(amountRaw)}
              </p>
            </div>

            {mode !== 'goal' && !isEditing && (
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-900">
                {(['DOP', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setCurrency(curr)}
                    className={`rounded-md px-2.5 py-1.5 transition ${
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

          <div className="flex flex-wrap gap-1.5">
            {quickChips.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => addChip(preset)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-slate-700 transition active:scale-95 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200"
              >
                +{formatMoney(preset, effectiveCurrency)}
              </button>
            ))}
          </div>

          {mode === 'expense' && (
            selectableCategories.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No tienes sobres de gasto activos. Crea uno primero en <strong>Presupuesto → + Sobre</strong>.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {selectableCategories.map((cat) => {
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

                <div>
                  <input
                    type="text"
                    value={concept}
                    onChange={(e) => setConcept(e.target.value)}
                    onFocus={() => setTextFocused(true)}
                    onBlur={() => setTextFocused(false)}
                    placeholder="¿Qué fue en específico? Ej. Snickers, Uber, café... (opcional)"
                    maxLength={50}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                  />
                  {recentConcepts.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {recentConcepts.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setConcept(item)}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                            concept.toLowerCase() === item.toLowerCase()
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {mode === 'income' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {INCOME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setIncomeName(preset)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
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
                onFocus={() => setTextFocused(true)}
                onBlur={() => setTextFocused(false)}
                placeholder="Fuente del ingreso (ej. Sueldo, Quincena, Freelance...)"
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

          <div className="flex flex-wrap items-center gap-1.5">
            {mode !== 'goal' ? (
              <button
                type="button"
                onClick={() => setIsFixed((prev) => !prev)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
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
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  linkToBudget
                    ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400'
                }`}
              >
                <Wallet className="h-3 w-3" />
                <span>{linkToBudget ? `Del presupuesto (${effectivePeriod})` : 'Ahorro externo'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowMetaInputs((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400"
            >
              <Calendar className="h-3 w-3" />
              <span>{date}</span>
              <FileText className="ml-1 h-3 w-3" />
              <span>{note ? 'Con motivo' : '+ Motivo'}</span>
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
                onFocus={() => setTextFocused(true)}
                onBlur={() => setTextFocused(false)}
                placeholder={
                  mode === 'expense'
                    ? '¿Por qué lo compraste? / Descripción (opcional)'
                    : 'Nota opcional...'
                }
                maxLength={100}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          {/* The in-app keypad hides while a text field has the system keyboard open. */}
          {!textFocused && (
            <NumericKeypad
              value={amountRaw}
              onChange={(val) => {
                setAmountRaw(val);
                setError(null);
              }}
            />
          )}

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
            {isEditing
              ? 'Guardar cambios'
              : mode === 'expense'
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
