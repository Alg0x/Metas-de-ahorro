import { HardDrive, Menu, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { MainSection } from './BottomNav';

interface HeaderProps {
  theme: ThemeMode;
  activeSection: MainSection;
  isDrawerOpen: boolean;
  onOpenDrawer: () => void;
  onToggleTheme: () => void;
  onOpenBackup: () => void;
}

const SECTION_SUBTITLE: Record<MainSection, string> = {
  dashboard: 'Resumen visual del mes',
  budget: 'Presupuesto y sobres',
  goals: 'Metas de ahorro',
};

export function Header({
  theme,
  activeSection,
  isDrawerOpen,
  onOpenDrawer,
  onToggleTheme,
  onOpenBackup,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b1120]/90">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-3 py-2 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Abrir menú principal"
            aria-expanded={isDrawerOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-sm font-bold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-base">
              Mis Metas
            </h1>
            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              {SECTION_SUBTITLE[activeSection]}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenBackup}
            title="Respaldo y datos"
            aria-label="Respaldo y datos"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <HardDrive className="h-4 w-4" />
            <span className="hidden sm:inline">Respaldo</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
