import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, X } from 'lucide-react';
import { validateAmountInput } from '../domain/calculations';
import type { GoalInput } from '../hooks/useSavingsStore';
import {
  GOAL_CATEGORIES,
  GOAL_COLOR_LIST,
  GOAL_PRESETS,
  type Currency,
  type GoalCategory,
  type GoalColor,
  type SavingsGoal,
} from '../types/savings';
import { CategoryIcon } from './CategoryIcon';

interface GoalFormModalProps {
  isOpen: boolean;
  editingGoal: SavingsGoal | null;
  hasMovements?: boolean;
  onClose: () => void;
  onSubmit: (payload: GoalInput) => void;
}

export function GoalFormModal({
  isOpen,
  editingGoal,
  hasMovements = false,
  onClose,
  onSubmit,
}: GoalFormModalProps) {
  const [name, setName] = useState('');
  const [targetRaw, setTargetRaw] = useState('');
  const [currency, setCurrency] = useState<Currency>('DOP');
  const [deadline, setDeadline] = useState('');
  const [category, setCategory] = useState<GoalCategory>('vehiculo');
  const [color, setColor] = useState<GoalColor>('emerald');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingGoal) {
      setName(editingGoal.name);
      setTargetRaw(String(editingGoal.targetAmount));
      setCurrency(editingGoal.currency);
      setDeadline(editingGoal.deadline ?? '');
      setCategory(editingGoal.category);
      setColor(editingGoal.color);
      setNotes(editingGoal.notes ?? '');
    } else {
      setName('');
      setTargetRaw('');
      setCurrency('DOP');
      setDeadline('');
      setCategory('vehiculo');
      setColor('emerald');
      setNotes('');
    }
    setError(null);
  }, [isOpen, editingGoal]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Escribe qué quieres lograr en esta meta.');
      return;
    }

    const amountResult = validateAmountInput(targetRaw);
    if (!amountResult.ok) {
      setError(amountResult.error);
      return;
    }

    onSubmit({
      name: trimmedName,
      targetAmount: amountResult.value,
      currency,
      deadline: deadline || undefined,
      category,
      color,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-form-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="goal-form-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {editingGoal ? 'Editar meta de ahorro' : 'Crear nueva meta de ahorro'}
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

        {!editingGoal && (
          <div className="mt-3">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
              Ideas rápidas
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {GOAL_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setName(preset.name);
                    setCategory(preset.category);
                    setColor(preset.color);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-500/50 hover:bg-emerald-500/10 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="goal-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              ¿Para qué quieres ahorrar? *
            </label>
            <input
              id="goal-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Comprar un carro, Fondo de emergencia..."
              maxLength={80}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="goal-target"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Monto objetivo *
              </label>
              <input
                id="goal-target"
                type="text"
                inputMode="decimal"
                value={targetRaw}
                onChange={(e) => setTargetRaw(e.target.value)}
                placeholder="Ej. 150000"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="goal-currency"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Moneda
              </label>
              <select
                id="goal-currency"
                value={currency}
                disabled={Boolean(editingGoal && hasMovements)}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="DOP">RD$ (Pesos)</option>
                <option value="USD">US$ (Dólares)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-deadline"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Fecha límite (opcional — calcula tu ritmo de ahorro)
            </label>
            <input
              id="goal-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Categoría
            </span>
            <div className="grid grid-cols-4 gap-2">
              {GOAL_CATEGORIES.map((item) => {
                const selected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-medium transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
                    }`}
                  >
                    <CategoryIcon category={item.id} className="h-4 w-4" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Color de la barra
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
                        ? `ring-2 ${token.ring} ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-110`
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-notes"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Especificaciones o notas (opcional)
            </label>
            <textarea
              id="goal-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Inicial 20%, apartar RD$ 5,000 cada quincena..."
              maxLength={300}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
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
              {editingGoal ? 'Guardar cambios' : 'Crear meta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
