import { HardDrive, Moon, Plus, Sun, Target } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenBackup: () => void;
  onOpenNewGoal: () => void;
  showNewButton: boolean;
}

export function Header({
  theme,
  onToggleTheme,
  onOpenBackup,
  onOpenNewGoal,
  showNewButton,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b1120]/90">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-3.5 py-2.5 sm:px-5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400">
            <Target className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-base">
              Mis Metas
            </h1>
            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Ahorro personal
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

          {showNewButton && (
            <button
              type="button"
              onClick={onOpenNewGoal}
              className="hidden h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-[0.98] sm:inline-flex"
            >
              <Plus className="h-4 w-4" />
              <span>Nueva meta</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
