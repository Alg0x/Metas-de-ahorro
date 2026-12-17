import { LayoutDashboard, PieChart, Plus, Target } from 'lucide-react';

export type MainSection = 'dashboard' | 'budget' | 'goals';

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
  const tabBtn = (section: MainSection, label: string, Icon: typeof PieChart) => {
    const selected = activeSection === section;
    return (
      <button
        type="button"
        onClick={() => onSelectSection(section)}
        aria-current={selected ? 'page' : undefined}
        className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition sm:text-[11px] ${
          selected
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <span
          className={`rounded-full px-3 py-0.5 transition ${
            selected ? 'bg-emerald-500/15' : ''
          }`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="truncate">{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0b1120]/95"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4 items-center px-2 py-1.5 sm:px-4">
        {tabBtn('dashboard', 'Dashboard', LayoutDashboard)}
        {tabBtn('budget', 'Presupuesto', PieChart)}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            title="Registro rápido"
            aria-label="Registro rápido"
            className="flex h-11 w-14 -translate-y-1 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-500 active:scale-[0.95]"
          >
            <Plus className="h-6 w-6 stroke-[2.5]" />
          </button>
        </div>

        {tabBtn('goals', 'Metas', Target)}
      </div>
    </nav>
  );
}
