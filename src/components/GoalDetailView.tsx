import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  calculateSavingPace,
  formatMoney,
  formatShortDate,
  type GoalProgress,
} from '../domain/calculations';
import {
  GOAL_CATEGORIES,
  GOAL_COLOR_TOKENS,
  type SavingsGoal,
  type SavingsTransaction,
  type TransactionType,
} from '../types/savings';
import { CategoryIcon } from './CategoryIcon';

interface GoalDetailViewProps {
  goal: SavingsGoal;
  progress: GoalProgress;
  transactions: SavingsTransaction[];
  onBack: () => void;
  onEdit: () => void;
  onToggleArchive: () => void;
  onDeleteGoal: () => void;
  onQuickTransaction: (type: TransactionType) => void;
  onEditTransaction: (tx: SavingsTransaction) => void;
  onDeleteTransaction: (txId: string) => void;
}

export function GoalDetailView({
  goal,
  progress,
  transactions,
  onBack,
  onEdit,
  onToggleArchive,
  onDeleteGoal,
  onQuickTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: GoalDetailViewProps) {
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState(false);
  const [pendingTxDeleteId, setPendingTxDeleteId] = useState<string | null>(null);

  const color = GOAL_COLOR_TOKENS[goal.color];
  const categoryLabel =
    GOAL_CATEGORIES.find((c) => c.id === goal.category)?.label ?? 'Otro';
  const pace = calculateSavingPace(progress.remainingAmount, goal.deadline);
  const isArchived = goal.status === 'archived';
  const hasBudgetLinks = transactions.some((tx) => Boolean(tx.budgetPeriodMonth));

  const sortedTransactions = [...transactions].sort((a, b) => {
    const dateDiff = b.date.localeCompare(a.date);
    if (dateDiff !== 0) return dateDiff;
    return b.createdAt.localeCompare(a.createdAt);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onEdit}
            title="Editar meta"
            aria-label="Editar meta"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Pencil className="h-4 w-4" />
            <span className="hidden sm:inline">Editar</span>
          </button>

          <button
            type="button"
            onClick={onToggleArchive}
            title={isArchived ? 'Reactivar meta' : 'Archivar meta'}
            aria-label={isArchived ? 'Reactivar meta' : 'Archivar meta'}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isArchived ? (
              <ArchiveRestore className="h-4 w-4" />
            ) : (
              <Archive className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {isArchived ? 'Reactivar' : 'Archivar'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteGoal((prev) => !prev)}
            title="Eliminar meta"
            aria-label="Eliminar meta"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/80"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {confirmDeleteGoal && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4">
          <p className="text-sm font-semibold text-rose-700 dark:text-rose-200">
            ¿Eliminar esta meta y todos sus movimientos? Esta acción no se puede deshacer.
          </p>
          {hasBudgetLinks && (
            <p className="mt-1 text-xs text-rose-700/90 dark:text-rose-200/90">
              Sus abonos reflejados en tus presupuestos mensuales desaparecerán y ese dinero volverá
              a figurar como «libre» en esos meses. Si ya cumpliste la meta, mejor archívala.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteGoal(false)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Cancelar
            </button>
            {!isArchived && (
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteGoal(false);
                  onToggleArchive();
                }}
                className="rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
              >
                Archivar en su lugar
              </button>
            )}
            <button
              type="button"
              onClick={onDeleteGoal}
              className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Sí, eliminar meta
            </button>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${color.iconBg} ${color.iconText}`}
            >
              <CategoryIcon category={goal.category} className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {categoryLabel} · {goal.currency}
              </span>
              <h2 className="truncate text-xl font-extrabold text-slate-900 dark:text-white">
                {goal.name}
              </h2>
            </div>
          </div>

          <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold tabular-nums ${color.badge}`}>
            {progress.rawPercentage}%
          </span>
        </div>

        <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${color.bar}`}
            style={{ width: `${progress.barPercentage}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-950/60 [&>div]:min-w-0">
          <div>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Ahorrado
            </span>
            <span className="block truncate text-xs font-bold tabular-nums text-slate-900 dark:text-white sm:text-base">
              {formatMoney(progress.savedAmount, goal.currency)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Te falta
            </span>
            <span className="block truncate text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-base">
              {progress.isReached
                ? '¡Lograda!'
                : formatMoney(progress.remainingAmount, goal.currency)}
            </span>
          </div>
          <div className="text-right">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Objetivo
            </span>
            <span className="block truncate text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200 sm:text-base">
              {formatMoney(goal.targetAmount, goal.currency)}
            </span>
          </div>
        </div>

        {(goal.notes || goal.deadline) && (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            {goal.deadline && (
              <p className="inline-flex items-center gap-1.5 font-medium">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Fecha límite: <strong>{formatShortDate(goal.deadline)}</strong>
              </p>
            )}
            {goal.notes && (
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                {goal.notes}
              </p>
            )}
          </div>
        )}

        {!isArchived && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onQuickTransaction('deposit')}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-[0.98]"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>Abonar dinero</span>
            </button>

            <button
              type="button"
              disabled={progress.savedAmount <= 0}
              onClick={() => onQuickTransaction('withdrawal')}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>Retirar dinero</span>
            </button>
          </div>
        )}
      </section>

      {pace && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-emerald-500" />
              Ritmo sugerido
            </h3>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {pace.isOverdue
                ? 'Fecha límite vencida'
                : `${pace.daysLeft} ${pace.daysLeft === 1 ? 'día restante' : 'días restantes'}`}
            </span>
          </div>

          {pace.isOverdue ? (
            <p className="mt-2 text-xs text-amber-600 dark:text-amber-300">
              La fecha límite ya pasó. Puedes editar la meta para ajustar la fecha o abonar los{' '}
              <strong>{formatMoney(progress.remainingAmount, goal.currency)}</strong> restantes.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'Diario', value: pace.perDay },
                { label: 'Semanal', value: pace.perWeek },
                { label: 'Quincenal', value: pace.perBiweekly },
                { label: 'Mensual', value: pace.perMonth },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60"
                >
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {item.label}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {formatMoney(item.value, goal.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/90 sm:p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Historial de movimientos
          </h3>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {sortedTransactions.length}{' '}
            {sortedTransactions.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        {sortedTransactions.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Aún no hay abonos ni retiros en esta meta. Toca <strong>Abonar dinero</strong> para empezar.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {sortedTransactions.map((tx) => {
              const isDeposit = tx.type === 'deposit';
              const confirming = pendingTxDeleteId === tx.id;
              return (
                <li key={tx.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isDeposit
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isDeposit ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowDownLeft className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {tx.note || (isDeposit ? 'Abono' : 'Retiro')}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {isDeposit ? 'Abono' : 'Retiro'} · {formatShortDate(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className={`mr-1 text-sm font-bold tabular-nums ${
                          isDeposit
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isDeposit ? '+' : '-'}
                        {formatMoney(tx.amount, goal.currency)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        title="Editar movimiento"
                        aria-label="Editar movimiento"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPendingTxDeleteId(confirming ? null : tx.id)
                        }
                        title="Eliminar movimiento"
                        aria-label="Eliminar movimiento"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {confirming && (
                    <div className="mt-2 flex items-center justify-end gap-2 rounded-xl bg-rose-500/10 px-3 py-2 text-xs">
                      <span className="mr-auto font-medium text-rose-700 dark:text-rose-200">
                        ¿Borrar este movimiento?
                      </span>
                      <button
                        type="button"
                        onClick={() => setPendingTxDeleteId(null)}
                        className="rounded-lg px-2.5 py-1 font-semibold text-slate-600 dark:text-slate-300"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTransaction(tx.id);
                          setPendingTxDeleteId(null);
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
