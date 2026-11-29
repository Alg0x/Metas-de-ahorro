import { Wallet } from 'lucide-react';
import { formatMoney, type CurrencySummary, type DashboardTotals } from '../domain/calculations';

interface DashboardSummaryProps {
  totals: DashboardTotals;
}

function CurrencyCard({ summary }: { summary: CurrencySummary }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/70 p-3.5 shadow-sm dark:border-slate-800/90 dark:from-slate-900 dark:to-slate-900/70 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Wallet className="h-3.5 w-3.5 text-emerald-500" />
            Total ahorrado ({summary.currency === 'DOP' ? 'Pesos' : 'Dólares'})
          </span>
          <p className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {formatMoney(summary.totalSaved, summary.currency)}
          </p>
        </div>

        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300">
          {summary.percentage}%
        </span>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
          style={{ width: `${summary.percentage}%` }}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          Meta:{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {formatMoney(summary.totalTarget, summary.currency)}
          </strong>
        </span>
        <span>
          Falta:{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {formatMoney(summary.totalRemaining, summary.currency)}
          </strong>
        </span>
      </div>
    </div>
  );
}

export function DashboardSummary({ totals }: DashboardSummaryProps) {
  const summaries = (['DOP', 'USD'] as const)
    .map((c) => totals.byCurrency[c])
    .filter((s) => s.goalCount > 0);

  if (summaries.length === 0) return null;

  return (
    <section
      aria-label="Resumen de ahorros"
      className={summaries.length > 1 ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}
    >
      {summaries.map((summary) => (
        <CurrencyCard key={summary.currency} summary={summary} />
      ))}
    </section>
  );
}
