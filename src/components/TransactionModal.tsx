import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, Wallet, X } from 'lucide-react';
import { deriveYearMonthFromDate } from '../domain/budgetCalculations';
import {
  formatMoney,
  getTodayDateString,
  validateAmountInput,
  type GoalProgress,
} from '../domain/calculations';
import type { TransactionInput } from '../hooks/useSavingsStore';
import type {
  GoalStatus,
  SavingsGoal,
  SavingsTransaction,
  TransactionType,
} from '../types/savings';

interface TransactionModalProps {
  isOpen: boolean;
  goal: SavingsGoal | null;
  progress: GoalProgress | null;
  initialType: TransactionType;
  editingTx?: SavingsTransaction | null;
  onClose: () => void;
  onSubmit: (
    input: TransactionInput,
    editingTxId?: string,
  ) => { ok: true; newStatus: GoalStatus; txId: string } | { ok: false; error: string };
}

const NOTE_SUGGESTIONS = ['Sueldo', 'Quincena', 'Extra', 'Emergencia'];

export function TransactionModal({
  isOpen,
  goal,
  progress,
  initialType,
  editingTx = null,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountRaw, setAmountRaw] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [linkToBudget, setLinkToBudget] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTx) {
      setType(editingTx.type);
      setAmountRaw(String(editingTx.amount));
      setNote(editingTx.note ?? '');
      setDate(editingTx.date);
      setLinkToBudget(Boolean(editingTx.budgetPeriodMonth));
      setError(null);
      return;
    }
    setType(initialType);
    setAmountRaw('');
    setNote('');
    setDate(getTodayDateString());
    setLinkToBudget(initialType === 'deposit');
    setError(null);
  }, [isOpen, initialType, goal?.id, editingTx]);

  if (!isOpen || !goal || !progress) return null;

  const isEditing = editingTx !== null;
  const isDeposit = type === 'deposit';
  const quickAmounts = goal.currency === 'DOP' ? [500, 1000, 2500, 5000] : [10, 25, 50, 100];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateAmountInput(amountRaw);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    const effectiveDate = date || getTodayDateString();
    const result = onSubmit(
      {
        goalId: goal.id,
        type,
        amount: parsed.value,
        note: note.trim() || undefined,
        date: effectiveDate,
        budgetPeriodMonth: linkToBudget ? deriveYearMonthFromDate(effectiveDate) : undefined,
      },
      editingTx?.id,
    );

    if (!result.ok) {
      setError(result.error);
      return;
    }

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="tx-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              {isEditing
                ? isDeposit
                  ? 'Editar abono'
                  : 'Editar retiro'
                : isDeposit
                  ? 'Abonar dinero'
                  : 'Retirar dinero'}
            </h2>
            <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              {goal.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setType('deposit');
              setLinkToBudget(true);
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              isDeposit
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Abonar
          </button>
          <button
            type="button"
            disabled={!isEditing && progress.savedAmount <= 0}
            onClick={() => {
              setType('withdrawal');
              if (!isEditing) setLinkToBudget(false);
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
              !isDeposit
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            Retirar
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <span className="text-slate-500 dark:text-slate-400">
            Ahorrado:{' '}
            <strong className="text-slate-900 dark:text-white">
              {formatMoney(progress.savedAmount, goal.currency)}
            </strong>
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            Falta:{' '}
            <strong className="text-slate-900 dark:text-white">
              {formatMoney(progress.remainingAmount, goal.currency)}
            </strong>
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="tx-amount"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Monto ({goal.currency === 'DOP' ? 'RD$' : 'US$'}) *
            </label>
            <input
              id="tx-amount"
              type="text"
              inputMode="decimal"
              value={amountRaw}
              onChange={(e) => {
                setAmountRaw(e.target.value);
                setError(null);
              }}
              placeholder={goal.currency === 'DOP' ? 'Ej. 2000' : 'Ej. 50'}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-lg font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />

            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickAmounts.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAmountRaw(String(preset));
                    setError(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500/50 hover:bg-emerald-500/10 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200"
                >
                  {formatMoney(preset, goal.currency)}
                </button>
              ))}

              {isDeposit && progress.remainingAmount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmountRaw(String(progress.remainingAmount));
                    setError(null);
                  }}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                >
                  Completar meta
                </button>
              )}

              {!isDeposit && progress.savedAmount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmountRaw(String(progress.savedAmount));
                    setError(null);
                  }}
                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
                >
                  Retirar todo
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-note"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Nota o concepto (opcional)
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Sueldo, quincena, ingreso extra..."
              maxLength={120}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {NOTE_SUGGESTIONS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setNote(tag)}
                  className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-date"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Fecha
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="button"
            onClick={() => setLinkToBudget((prev) => !prev)}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              linkToBudget
                ? 'border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5" />
              {isDeposit ? 'Reflejar en presupuesto del mes' : 'Devolver al disponible de este mes'}
            </span>
            <span>{linkToBudget ? 'Sí' : 'No'}</span>
          </button>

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
              className={`min-h-11 flex-1 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] ${
                isDeposit
                  ? 'bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-500'
                  : 'bg-rose-600 shadow-rose-600/20 hover:bg-rose-500'
              }`}
            >
              {isEditing
                ? 'Guardar cambios'
                : isDeposit
                  ? 'Confirmar abono'
                  : 'Confirmar retiro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
