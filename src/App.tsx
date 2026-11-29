import { useEffect, useMemo, useState } from 'react';
import { PiggyBank, Plus } from 'lucide-react';
import {
  calculateDashboardTotals,
  calculateGoalProgress,
  getTodayDateString,
} from './domain/calculations';
import { buildTransactionsCsv } from './domain/exportCsv';
import { BackupModal } from './components/BackupModal';
import { DashboardSummary } from './components/DashboardSummary';
import { GoalCard } from './components/GoalCard';
import { GoalDetailView } from './components/GoalDetailView';
import { GoalFormModal } from './components/GoalFormModal';
import { Header } from './components/Header';
import { TransactionModal } from './components/TransactionModal';
import { useSavingsStore, type GoalInput } from './hooks/useSavingsStore';
import { useTheme } from './hooks/useTheme';
import type { GoalStatus, SavingsGoal, TransactionType } from './types/savings';

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    goals,
    transactions,
    createGoal,
    updateGoal,
    setGoalArchived,
    deleteGoal,
    addTransaction,
    deleteTransaction,
    exportBackup,
    parseBackup,
    importData,
  } = useSavingsStore();

  const [activeTab, setActiveTab] = useState<GoalStatus>('active');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [txModalState, setTxModalState] = useState<{
    isOpen: boolean;
    goalId: string | null;
    type: TransactionType;
  }>({ isOpen: false, goalId: null, type: 'deposit' });
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const progressByGoalId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateGoalProgress>>();
    for (const goal of goals) {
      map.set(goal.id, calculateGoalProgress(goal, transactions));
    }
    return map;
  }, [goals, transactions]);

  const totals = useMemo(
    () => calculateDashboardTotals(goals, transactions),
    [goals, transactions],
  );

  const selectedGoal = useMemo(
    () => goals.find((g) => g.id === selectedGoalId) ?? null,
    [goals, selectedGoalId],
  );

  const filteredGoals = useMemo(
    () => goals.filter((g) => g.status === activeTab),
    [goals, activeTab],
  );

  const txModalGoal = useMemo(
    () => goals.find((g) => g.id === txModalState.goalId) ?? null,
    [goals, txModalState.goalId],
  );

  const openCreateGoal = () => {
    setEditingGoal(null);
    setIsGoalModalOpen(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setIsGoalModalOpen(true);
  };

  const handleGoalSubmit = (payload: GoalInput) => {
    if (editingGoal) {
      updateGoal(editingGoal.id, payload);
      setToast('Meta actualizada');
    } else {
      createGoal(payload);
      setActiveTab('active');
      setToast('Nueva meta creada');
    }
  };

  const handleOpenTransaction = (goalId: string, type: TransactionType) => {
    setTxModalState({ isOpen: true, goalId, type });
  };

  const handleExportJson = () => {
    const backup = exportBackup();
    downloadTextFile(
      `mis-metas-backup-${getTodayDateString()}.json`,
      JSON.stringify(backup, null, 2),
      'application/json',
    );
    setToast('Respaldo JSON descargado');
  };

  const handleExportCsv = () => {
    const csv = buildTransactionsCsv(goals, transactions);
    downloadTextFile(
      `mis-metas-movimientos-${getTodayDateString()}.csv`,
      csv,
      'text/csv;charset=utf-8',
    );
    setToast('Historial CSV exportado');
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenBackup={() => setIsBackupModalOpen(true)}
        onOpenNewGoal={openCreateGoal}
        showNewButton={!selectedGoal}
      />

      <main className="mx-auto max-w-2xl px-3.5 pb-20 pt-3.5 sm:px-5">
        {selectedGoal ? (
          <GoalDetailView
            goal={selectedGoal}
            progress={progressByGoalId.get(selectedGoal.id)!}
            transactions={transactions.filter((tx) => tx.goalId === selectedGoal.id)}
            onBack={() => setSelectedGoalId(null)}
            onEdit={() => openEditGoal(selectedGoal)}
            onToggleArchive={() => {
              const nextArchived = selectedGoal.status !== 'archived';
              setGoalArchived(selectedGoal.id, nextArchived);
              setToast(nextArchived ? 'Meta archivada' : 'Meta reactivada');
            }}
            onDeleteGoal={() => {
              deleteGoal(selectedGoal.id);
              setSelectedGoalId(null);
              setToast('Meta eliminada');
            }}
            onQuickTransaction={(type) => handleOpenTransaction(selectedGoal.id, type)}
            onDeleteTransaction={(txId) => {
              deleteTransaction(txId);
              setToast('Movimiento eliminado');
            }}
          />
        ) : goals.length === 0 ? (
          <section className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <PiggyBank className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
              Empieza tu primera meta de ahorro
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Registra qué quieres conseguir —un carro, un fondo de emergencia o un equipo—,
              anota cada abono o retiro y mira tu barra avanzar en segundos.
            </p>
            <button
              type="button"
              onClick={openCreateGoal}
              className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-500 active:scale-[0.98]"
            >
              <Plus className="h-5 w-5" />
              <span>Crear nueva meta de ahorro</span>
            </button>
          </section>
        ) : (
          <div className="space-y-3.5">
            <DashboardSummary totals={totals} />

            <div className="flex items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Filtrar metas"
                className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
              >
                {(
                  [
                    { id: 'active', label: 'Activas', count: totals.counts.active },
                    { id: 'completed', label: 'Logradas', count: totals.counts.completed },
                    { id: 'archived', label: 'Archivadas', count: totals.counts.archived },
                  ] as const
                ).map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                          selected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredGoals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
                {activeTab === 'active' && 'No tienes metas activas ahora mismo.'}
                {activeTab === 'completed' && 'Todavía no has completado ninguna meta.'}
                {activeTab === 'archived' && 'No tienes metas archivadas.'}
              </div>
            ) : (
              <div className="grid gap-2.5">
                {filteredGoals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    progress={progressByGoalId.get(goal.id)!}
                    onSelect={setSelectedGoalId}
                    onQuickTransaction={handleOpenTransaction}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {!selectedGoal && goals.length > 0 && (
        <button
          type="button"
          onClick={openCreateGoal}
          className="fixed bottom-5 right-5 z-20 inline-flex h-13 items-center gap-2 rounded-2xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-500 active:scale-[0.97] sm:hidden"
        >
          <Plus className="h-5 w-5" />
          <span>Nueva meta</span>
        </button>
      )}

      <GoalFormModal
        isOpen={isGoalModalOpen}
        editingGoal={editingGoal}
        onClose={() => {
          setIsGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSubmit={handleGoalSubmit}
      />

      <TransactionModal
        isOpen={txModalState.isOpen}
        goal={txModalGoal}
        progress={txModalGoal ? progressByGoalId.get(txModalGoal.id) ?? null : null}
        initialType={txModalState.type}
        onClose={() =>
          setTxModalState((prev) => ({ ...prev, isOpen: false, goalId: null }))
        }
        onSubmit={(input) => {
          const res = addTransaction(input);
          if (res.ok) {
            if (res.newStatus === 'completed' && input.type === 'deposit') {
              setToast('¡Meta completada!');
            } else {
              setToast(input.type === 'deposit' ? 'Abono registrado' : 'Retiro registrado');
            }
          }
          return res;
        }}
      />

      <BackupModal
        isOpen={isBackupModalOpen}
        goalsCount={goals.length}
        transactionsCount={transactions.length}
        onClose={() => setIsBackupModalOpen(false)}
        onExportJson={handleExportJson}
        onExportCsv={handleExportCsv}
        onParseBackup={parseBackup}
        onConfirmImport={(nextData) => {
          importData(nextData);
          setSelectedGoalId(null);
          setToast('Respaldo importado');
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-emerald-500 dark:text-slate-950"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
