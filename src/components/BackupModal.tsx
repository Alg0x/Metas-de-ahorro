import { useState, type ChangeEvent } from 'react';
import { Download, FileSpreadsheet, Smartphone, Upload, X } from 'lucide-react';
import type { BackupParseResult } from '../storage/repository';
import type { SavingsData } from '../types/savings';

interface BackupModalProps {
  isOpen: boolean;
  goalsCount: number;
  transactionsCount: number;
  onClose: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onParseBackup: (raw: unknown) => BackupParseResult;
  onConfirmImport: (data: SavingsData) => void;
}

export function BackupModal({
  isOpen,
  goalsCount,
  transactionsCount,
  onClose,
  onExportJson,
  onExportCsv,
  onParseBackup,
  onConfirmImport,
}: BackupModalProps) {
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingData, setPendingData] = useState<SavingsData | null>(null);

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
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="backup-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-white"
            >
              Respaldo y datos locales
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {goalsCount} {goalsCount === 1 ? 'meta' : 'metas'} · {transactionsCount}{' '}
              {transactionsCount === 1 ? 'movimiento' : 'movimientos'} guardados aquí
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={onExportJson}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Exportar respaldo (.json)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Guarda una copia completa para moverla a tu teléfono o PC.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={transactionsCount === 0}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Exportar movimientos (.csv)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Abre tu historial completo en Excel o LibreOffice Calc.
              </p>
            </div>
          </button>

          <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Importar respaldo (.json)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Restaura metas y movimientos desde otro dispositivo.
              </p>
            </div>
            <input
              type="file"
              accept="application/json,.json"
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
              Listo para importar: {pendingData.goals.length} metas y{' '}
              {pendingData.transactions.length} movimientos. Esto reemplazará los datos
              actuales en este navegador.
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

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
          <p className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
            <Smartphone className="h-4 w-4 text-emerald-500" />
            Cómo tenerla como app en Android
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              <strong>Chrome:</strong> Menú (⋮) → <em>Instalar aplicación</em> o{' '}
              <em>Agregar a pantalla principal</em>.
            </li>
            <li>
              <strong>Firefox:</strong> Menú (⋮) → <em>Instalar</em> o{' '}
              <em>Agregar a pantalla de inicio</em>.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
