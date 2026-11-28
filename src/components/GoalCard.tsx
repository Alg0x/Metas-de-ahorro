import { ArrowDownLeft, ArrowUpRight, Calendar, CheckCircle2, Archive } from 'lucide-react';
import { formatMoney, formatShortDate, type GoalProgress } from '../domain/calculations';
import { GOAL_COLOR_TOKENS, type SavingsGoal, type TransactionType } from '../types/savings';
import { CategoryIcon } from './CategoryIcon';

interface GoalCardProps {
  goal: SavingsGoal;
  progress: GoalProgress;
  onSelect: (goalId: string) => void;
  onQuickTransaction: (goalId: string, type: TransactionType) => void;
}

export function GoalCard({
  goal,
  progress,
  onSelect,
  onQuickTransaction,
}: GoalCardProps) {
  const color = GOAL_COLOR_TOKENS[goal.color];
  const isArchived = goal.status === 'archived';

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(goal.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(goal.id);
        }
      }}
      className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-slate-700 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color.iconBg} ${color.iconText}`}
          >
            <CategoryIcon category={goal.category} className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
              {goal.name}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Meta: {formatMoney(goal.targetAmount, goal.currency)}</span>
              {goal.deadline && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatShortDate(goal.deadline)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {progress.isReached && !isArchived && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Lograda
            </span>
          )}
          {isArchived && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              <Archive className="h-3.5 w-3.5" />
              Archivada
            </span>
          )}
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${color.badge}`}>
            {progress.rawPercentage}%
          </span>
        </div>
      </div>

      <div className="mt-4">
        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${color.bar}`}
            style={{ width: `${progress.barPercentage}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Ahorrado
            </span>
            <span className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
              {formatMoney(progress.savedAmount, goal.currency)}
            </span>
          </div>

          <div className="text-right">
            <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {progress.isReached ? 'Estado' : 'Te falta'}
            </span>
            <span
              className={`text-sm font-bold sm:text-base ${
                progress.isReached
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {progress.isReached
                ? '¡Meta completa!'
                : formatMoney(progress.remainingAmount, goal.currency)}
            </span>
          </div>
        </div>
      </div>

      {!isArchived && (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickTransaction(goal.id, 'deposit');
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/15 transition hover:bg-emerald-500 active:scale-[0.98]"
          >
            <ArrowUpRight className="h-4 w-4" />
            <span>Abonar</span>
          </button>

          <button
            type="button"
            disabled={progress.savedAmount <= 0}
            onClick={(e) => {
              e.stopPropagation();
              onQuickTransaction(goal.id, 'withdrawal');
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowDownLeft className="h-4 w-4" />
            <span>Retirar</span>
          </button>
        </div>
      )}
    </article>
  );
}
