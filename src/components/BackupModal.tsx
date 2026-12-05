import { useState, type ChangeEvent } from 'react';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import type { BackupParseResult } from '../storage/repository';
import type { AppStateV2 } from '../types/savings';

interface BackupModalProps {
  isOpen: boolean;
  goalsCount: number;
  transactionsCount: number;
  budgetEntriesCount: number;
  onClose: () => void;
  onExportJson: () => void;
  onExportGoalsCsv: () => void;
  onExportBudgetCsv: () => void;
  onParseBackup: (raw: unknown) => BackupParseResult;
  onConfirmImport: (data: AppStateV2) => void;
}

export function BackupModal({
  isOpen,
  goalsCount,
  transactionsCount,
  budgetEntriesCount,
  onClose,
  onExportJson,
  onExportGoalsCsv,
  onExportBudgetCsv,
  onParseBackup,
  onConfirmImport,
}: BackupModalProps) {
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingData, setPendingData] = useState<AppStateV2 | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setImportError(null);
    setPendingData(null);
    onClose();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsedJson: unknown = JSON.parse(text);
      const validated = onParseBackup(parsedJson);
      if (!validated.ok) {
        setPendingData(null);
        setImportError(validated.error);
        return;
      }
      setImportError(null);
      setPendingData(validated.data);
    } catch {
      setPendingData(null);
      setImportError('No se pudo leer el archivo JSON seleccionado.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={handleClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="backup-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white sm:text-lg"
            >
              Respaldo y datos locales
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {goalsCount} metas · {transactionsCount} mov. metas · {budgetEntriesCount} reg.
              presupuesto
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onExportJson}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Download className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                Exportar respaldo completo (.json)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Guarda metas y presupuesto para compartir o restaurar.
              </p>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportBudgetCsv}
              disabled={budgetEntriesCount === 0}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-4.5 w-4.5 shrink-0 text-sky-500" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  CSV Presupuesto
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  Ingresos y gastos
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onExportGoalsCsv}
              disabled={transactionsCount === 0}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-4.5 w-4.5 shrink-0 text-emerald-500" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  CSV Metas
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  Abonos y retiros
                </p>
              </div>
            </button>
          </div>

          <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
              <Upload className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white sm:text-sm">
                Importar respaldo (.json)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Compatible con respaldos v1 y v2.
              </p>
            </div>
            <input
              type="file"
              accept=".json,application/json,text/plain,application/octet-stream"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {importError && (
          <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-300">
            {importError}
          </p>
        )}

        {pendingData && (
          <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Listo para importar: {pendingData.goals.length} metas,{' '}
              {pendingData.transactions.length} movimientos de metas y{' '}
              {pendingData.budget.incomes.length + pendingData.budget.expenses.length}{' '}
              registros de presupuesto. Reemplazará los datos actuales.
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => setPendingData(null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirmImport(pendingData);
                  handleClose();
                }}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Confirmar importación
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
