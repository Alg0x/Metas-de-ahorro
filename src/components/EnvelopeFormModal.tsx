import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, Trash2, X } from 'lucide-react';
import { formatYearMonthLabel } from '../domain/budgetCalculations';
import { validateAmountInput } from '../domain/calculations';
import type { ExpenseCategoryInput } from '../hooks/useSavingsStore';
import {
  BUDGET_CATEGORY_ICONS,
  type BudgetCategoryIcon as BudgetIconName,
  type ExpenseCategory,
  type YearMonth,
} from '../types/budget';
import { GOAL_COLOR_LIST, type Currency, type GoalColor } from '../types/savings';
import { BudgetCategoryIcon } from './BudgetCategoryIcon';

interface EnvelopePreset {
  name: string;
  icon: BudgetIconName;
  color: GoalColor;
}

const ENVELOPE_PRESETS: readonly EnvelopePreset[] = [
  { name: 'Vivienda', icon: 'home', color: 'sky' },
  { name: 'Comida', icon: 'utensils', color: 'amber' },
  { name: 'Transporte', icon: 'car', color: 'teal' },
  { name: 'Servicios', icon: 'zap', color: 'violet' },
  { name: 'Ocio', icon: 'gamepad', color: 'violet' },
  { name: 'Salud', icon: 'heart', color: 'rose' },
  { name: 'Mascota', icon: 'paw', color: 'emerald' },
  { name: 'Deudas', icon: 'credit-card', color: 'rose' },
];

interface EnvelopeFormModalProps {
  isOpen: boolean;
  editingCategory: ExpenseCategory | null;
  currentLimit: number | null;
  hasExpenses: boolean;
  month: YearMonth;
  currency: Currency;
  onClose: () => void;
  onSubmit: (payload: ExpenseCategoryInput, limitAmount: number | null) => void;
  onRemove?: (categoryId: string) => void;
}

export function EnvelopeFormModal({
  isOpen,
  editingCategory,
  currentLimit,
  hasExpenses,
  month,
  currency,
  onClose,
  onSubmit,
  onRemove,
}: EnvelopeFormModalProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<BudgetIconName>('shopping');
  const [color, setColor] = useState<GoalColor>('emerald');
  const [limitRaw, setLimitRaw] = useState('');
  const [note, setNote] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingCategory) {
      setName(editingCategory.name);
      setIcon(editingCategory.icon);
      setColor(editingCategory.color);
      setLimitRaw(currentLimit && currentLimit > 0 ? String(currentLimit) : '');
      setNote(editingCategory.note ?? '');
    } else {
      setName('');
      setIcon('shopping');
      setColor('emerald');
      setLimitRaw('');
      setNote('');
    }
    setConfirmRemove(false);
    setError(null);
  }, [isOpen, editingCategory, currentLimit]);

  if (!isOpen) return null;

  const currencyLabel = currency === 'DOP' ? 'RD$' : 'US$';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Escribe un nombre para este sobre de gasto.');
      return;
    }

    let parsedLimit: number | null = null;
    const trimmedLimit = limitRaw.trim();
    if (trimmedLimit !== '' && Number(trimmedLimit) !== 0) {
      const amountResult = validateAmountInput(trimmedLimit);
      if (!amountResult.ok) {
        setError(amountResult.error);
        return;
      }
      parsedLimit = amountResult.value;
    }

    onSubmit(
      {
        name: trimmedName,
        icon,
        color,
        note: note.trim() || undefined,
      },
      parsedLimit,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="envelope-form-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="envelope-form-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {editingCategory ? 'Editar sobre de gasto' : 'Nuevo sobre de gasto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!editingCategory && (
          <div className="mt-3">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
              Ideas rápidas
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ENVELOPE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setName(preset.name);
                    setIcon(preset.icon);
                    setColor(preset.color);
                    setError(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:bg-emerald-500/10 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="envelope-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nombre del sobre *
            </label>
            <input
              id="envelope-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="Ej. Vivienda, Supermercado, Gasolina, Ocio..."
              maxLength={40}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="envelope-limit"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Tope mensual en {formatYearMonthLabel(month)} ({currencyLabel}) — opcional
            </label>
            <div className="flex items-center gap-2">
              <input
                id="envelope-limit"
                type="text"
                inputMode="decimal"
                value={limitRaw}
                onChange={(e) => {
                  setLimitRaw(e.target.value);
                  setError(null);
                }}
                placeholder="Sin tope (ej. 15000)"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
              />
              {limitRaw.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => {
                    setLimitRaw('');
                    setError(null);
                  }}
                  className="min-h-10 shrink-0 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Quitar tope
                </button>
              )}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Categoría / ícono
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {BUDGET_CATEGORY_ICONS.map((opt) => {
                const selected = icon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIcon(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1.5 py-2 text-[11px] font-medium transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
                    }`}
                  >
                    <BudgetCategoryIcon icon={opt.id} className="h-4 w-4" />
                    <span className="w-full truncate text-center">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Color del sobre
            </span>
            <div className="flex items-center gap-3">
              {GOAL_COLOR_LIST.map((token) => {
                const selected = color === token.id;
                return (
                  <button
                    key={token.id}
                    type="button"
                    onClick={() => setColor(token.id)}
                    title={token.label}
                    aria-label={`Color ${token.label}`}
                    className={`h-8 w-8 rounded-full ${token.swatch} transition ${
                      selected
                        ? `scale-110 ring-2 ${token.ring} ring-offset-2 ring-offset-white dark:ring-offset-slate-900`
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="envelope-note"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nota adicional (opcional)
            </label>
            <textarea
              id="envelope-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Alquiler, agua, mantenimiento o reglas de este sobre..."
              maxLength={140}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 flex-1 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-[0.98]"
            >
              {editingCategory ? 'Guardar cambios' : 'Crear sobre'}
            </button>
          </div>
        </form>

        {editingCategory && onRemove && (
          <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
            {!confirmRemove ? (
              <button
                type="button"
                onClick={() => setConfirmRemove(true)}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-500/15 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Quitar sobre de gasto</span>
              </button>
            ) : (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs">
                <p className="font-semibold text-rose-700 dark:text-rose-200">
                  ¿Seguro que quieres quitar «{editingCategory.name}»?
                </p>
                {hasExpenses && (
                  <p className="mt-1 text-[11px] text-rose-700/90 dark:text-rose-200/90">
                    Tus gastos ya registrados en este sobre se mantendrán intactos en tu historial;
                    solo dejará de aparecer en tus sobres activos.
                  </p>
                )}
                <div className="mt-2.5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(false)}
                    className="rounded-lg px-3 py-1.5 font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRemove(editingCategory.id);
                      onClose();
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-500"
                  >
                    Sí, quitar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
