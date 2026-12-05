import { Archive, ArrowUpRight, Calendar, CheckCircle2 } from 'lucide-react';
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
      className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-slate-300 dark:border-slate-800/90 dark:bg-slate-900/80 dark:hover:border-slate-700"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${color.iconBg} ${color.iconText}`}
          >
            <CategoryIcon category={goal.category} className="h-4.5 w-4.5" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {goal.name}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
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

        <div className="flex shrink-0 items-center gap-1">
          {progress.isReached && !isArchived && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Lograda
            </span>
          )}
          {isArchived && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              <Archive className="h-3 w-3" />
              Archivada
            </span>
          )}
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${color.badge}`}>
            {progress.rawPercentage}%
          </span>
        </div>
      </div>

      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color.bar}`}
          style={{ width: `${progress.barPercentage}%` }}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0 text-xs">
          <span className="font-bold tabular-nums text-slate-900 dark:text-white">
            {formatMoney(progress.savedAmount, goal.currency)}
          </span>
          <span className="mx-1.5 text-slate-300 dark:text-slate-700">·</span>
          <span
            className={`font-medium tabular-nums ${
              progress.isReached
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {progress.isReached
              ? '¡Meta completa!'
              : `Falta ${formatMoney(progress.remainingAmount, goal.currency)}`}
          </span>
        </div>

        {!isArchived && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickTransaction(goal.id, 'deposit');
            }}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-xs shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-95"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>Abonar</span>
          </button>
        )}
      </div>
    </article>
  );
}
