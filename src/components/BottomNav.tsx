import { PieChart, Plus, Target } from 'lucide-react';

export type MainSection = 'budget' | 'goals';

interface BottomNavProps {
  activeSection: MainSection;
  onSelectSection: (section: MainSection) => void;
  onQuickAdd: () => void;
}

export function BottomNav({
  activeSection,
  onSelectSection,
  onQuickAdd,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0b1120]/95"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-3 items-center px-4 py-1.5">
        <button
          type="button"
          onClick={() => onSelectSection('budget')}
          aria-current={activeSection === 'budget' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold transition ${
            activeSection === 'budget'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <span
            className={`rounded-full px-4 py-0.5 transition ${
              activeSection === 'budget' ? 'bg-emerald-500/15' : ''
            }`}
          >
            <PieChart className="h-5 w-5" />
          </span>
          <span>Presupuesto</span>
        </button>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            title="Registro rápido"
            aria-label="Registro rápido"
            className="flex h-12 w-14 -translate-y-1.5 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-500 active:scale-[0.95]"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectSection('goals')}
          aria-current={activeSection === 'goals' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-semibold transition ${
            activeSection === 'goals'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <span
            className={`rounded-full px-4 py-0.5 transition ${
              activeSection === 'goals' ? 'bg-emerald-500/15' : ''
            }`}
          >
            <Target className="h-5 w-5" />
          </span>
          <span>Metas</span>
        </button>
      </div>
    </nav>
  );
}
