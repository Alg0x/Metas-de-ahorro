import { useEffect } from 'react';
import {
  FolderPlus,
  HardDrive,
  LayoutDashboard,
  Moon,
  PieChart,
  Plus,
  Sun,
  Target,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { MainSection } from './BottomNav';

interface NavigationDrawerProps {
  isOpen: boolean;
  activeSection: MainSection;
  activeGoalsCount: number;
  theme: ThemeMode;
  onClose: () => void;
  onSelectSection: (section: MainSection) => void;
  onQuickAdd: () => void;
  onCreateEnvelope: () => void;
  onCreateGoal: () => void;
  onOpenBackup: () => void;
  onToggleTheme: () => void;
}

export function NavigationDrawer({
  isOpen,
  activeSection,
  activeGoalsCount,
  theme,
  onClose,
  onSelectSection,
  onQuickAdd,
  onCreateEnvelope,
  onCreateGoal,
  onOpenBackup,
  onToggleTheme,
}: NavigationDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const navigate = (section: MainSection) => {
    onClose();
    onSelectSection(section);
  };

  const runAction = (fn: () => void) => {
    onClose();
    fn();
  };

  const navItems: {
    id: MainSection;
    label: string;
    subtitle: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      subtitle: 'Resumen visual y gastos',
      icon: LayoutDashboard,
    },
    {
      id: 'budget',
      label: 'Presupuesto',
      subtitle: 'Sobres, topes y movimientos',
      icon: PieChart,
    },
    {
      id: 'goals',
      label: 'Metas de ahorro',
      subtitle: 'Objetivos, abonos y ritmo',
      icon: Target,
      badge: activeGoalsCount > 0 ? activeGoalsCount : undefined,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Menú principal"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-72 max-w-[84vw] flex-col justify-between border-r border-slate-200 bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-2xl dark:border-slate-800 dark:bg-[#0b1120]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overflow-y-auto px-4 py-4">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">Mis Metas</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Presupuesto y ahorro
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar menú"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 space-y-1">
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Secciones
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const selected = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={selected ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    selected
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-tight">{item.label}</p>
                    <p className="truncate text-[11px] opacity-75">{item.subtitle}</p>
                  </div>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-1 border-t border-slate-100 pt-4 dark:border-slate-800/80">
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Acciones rápidas
            </p>
            <button
              type="button"
              onClick={() => runAction(onQuickAdd)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              <Plus className="h-4.5 w-4.5 text-emerald-500" />
              <span>Registrar movimiento</span>
            </button>
            <button
              type="button"
              onClick={() => runAction(onCreateEnvelope)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              <FolderPlus className="h-4.5 w-4.5 text-sky-500" />
              <span>Nuevo sobre de gasto</span>
            </button>
            <button
              type="button"
              onClick={() => runAction(onCreateGoal)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              <Target className="h-4.5 w-4.5 text-violet-500" />
              <span>Nueva meta de ahorro</span>
            </button>
          </div>

          <div className="mt-5 space-y-1 border-t border-slate-100 pt-4 dark:border-slate-800/80">
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Ajustes y datos
            </p>
            <button
              type="button"
              onClick={() => runAction(onOpenBackup)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              <HardDrive className="h-4.5 w-4.5 text-slate-500 dark:text-slate-400" />
              <span>Respaldo JSON y CSV</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              {theme === 'dark' ? (
                <Sun className="h-4.5 w-4.5 text-amber-400" />
              ) : (
                <Moon className="h-4.5 w-4.5 text-slate-500" />
              )}
              <span>{theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}</span>
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          Mis Metas v2.1 · 100% local y offline
        </div>
      </aside>
    </div>
  );
}
