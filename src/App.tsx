import { useEffect, useMemo, useState } from 'react';
import { PiggyBank, Plus } from 'lucide-react';
import { getCurrentYearMonth } from './domain/budgetCalculations';
import {
  calculateDashboardTotals,
  calculateGoalProgress,
  getTodayDateString,
} from './domain/calculations';
import { buildBudgetCsv, buildTransactionsCsv } from './domain/exportCsv';
import { BackupModal } from './components/BackupModal';
import { BottomNav, type MainSection } from './components/BottomNav';
import { BudgetView } from './components/BudgetView';
import { DashboardSummary } from './components/DashboardSummary';
import { DashboardView } from './components/DashboardView';
import { EnvelopeFormModal } from './components/EnvelopeFormModal';
import { GoalCard } from './components/GoalCard';
import { GoalDetailView } from './components/GoalDetailView';
import { GoalFormModal } from './components/GoalFormModal';
import { Header } from './components/Header';
import { NavigationDrawer } from './components/NavigationDrawer';
import {
  QuickEntryModal,
  type EditingEntry,
  type QuickEntryMode,
} from './components/QuickEntryModal';
import { TransactionModal } from './components/TransactionModal';
import { useBackHandler } from './hooks/useBackHandler';
import { useSavingsStore, type ExpenseCategoryInput, type GoalInput } from './hooks/useSavingsStore';
import { useTheme } from './hooks/useTheme';
import type { ExpenseCategory, YearMonth } from './types/budget';
import type {
  Currency,
  GoalStatus,
  SavingsGoal,
  SavingsTransaction,
  TransactionType,
} from './types/savings';
import { exportTextFile, type ExportResult } from './utils/fileExport';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    goals,
    transactions,
    budget,
    loadNotice,
    saveFailed,
    createGoal,
    updateGoal,
    setGoalArchived,
    deleteGoal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addIncome,
    updateIncome,
    deleteIncome,
    addExpense,
    updateExpense,
    deleteExpense,
    createCategory,
    updateCategory,
    removeCategory,
    cloneMonthFrom,
    exportBackup,
    parseBackup,
    importData,
  } = useSavingsStore();

  const [mainSection, setMainSection] = useState<MainSection>('dashboard');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [budgetMonth, setBudgetMonth] = useState<YearMonth>(getCurrentYearMonth);
  const [budgetCurrency, setBudgetCurrency] = useState<Currency>('DOP');

  const [activeTab, setActiveTab] = useState<GoalStatus>('active');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  const [txModalState, setTxModalState] = useState<{
    isOpen: boolean;
    goalId: string | null;
    type: TransactionType;
    editingTx: SavingsTransaction | null;
  }>({ isOpen: false, goalId: null, type: 'deposit', editingTx: null });

  const [quickModalState, setQuickModalState] = useState<{
    isOpen: boolean;
    mode: QuickEntryMode;
    categoryId?: string;
    goalId?: string;
  }>({ isOpen: false, mode: 'expense' });
  const [editingEntry, setEditingEntry] = useState<EditingEntry | null>(null);
  const [envelopeModalState, setEnvelopeModalState] = useState<{
    isOpen: boolean;
    category: ExpenseCategory | null;
    currentLimit: number | null;
  }>({ isOpen: false, category: null, currentLimit: null });

  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (loadNotice) setToast(loadNotice);
  }, [loadNotice]);

  useEffect(() => {
    if (saveFailed) {
      setToast('No se pudo guardar: el almacenamiento del dispositivo está lleno.');
    }
  }, [saveFailed]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const closeQuickModal = () => {
    setQuickModalState((prev) => ({ ...prev, isOpen: false }));
    setEditingEntry(null);
  };

  // Android back button / Escape: close the top-most layer before leaving the app.
  useBackHandler(() => {
    if (isBackupModalOpen) {
      setIsBackupModalOpen(false);
      return true;
    }
    if (envelopeModalState.isOpen) {
      setEnvelopeModalState({ isOpen: false, category: null, currentLimit: null });
      return true;
    }
    if (quickModalState.isOpen) {
      closeQuickModal();
      return true;
    }
    if (txModalState.isOpen) {
      setTxModalState((prev) => ({ ...prev, isOpen: false, goalId: null, editingTx: null }));
      return true;
    }
    if (isGoalModalOpen) {
      setIsGoalModalOpen(false);
      setEditingGoal(null);
      return true;
    }
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
      return true;
    }
    if (selectedGoalId) {
      setSelectedGoalId(null);
      return true;
    }
    if (mainSection !== 'dashboard') {
      setMainSection('dashboard');
      return true;
    }
    return false;
  });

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

  const editingGoalHasMovements = useMemo(
    () => (editingGoal ? transactions.some((tx) => tx.goalId === editingGoal.id) : false),
    [editingGoal, transactions],
  );

  const budgetEntriesCount = useMemo(
    () =>
      budget.incomes.length +
      budget.expenses.length +
      transactions.filter((tx) => Boolean(tx.budgetPeriodMonth)).length,
    [budget, transactions],
  );

  const editingEnvelopeHasExpenses = useMemo(
    () =>
      envelopeModalState.category
        ? budget.expenses.some((e) => e.categoryId === envelopeModalState.category!.id)
        : false,
    [envelopeModalState.category, budget.expenses],
  );

  const handleEnvelopeSubmit = (payload: ExpenseCategoryInput, limitAmount: number | null) => {
    const limitCtx = { month: budgetMonth, currency: budgetCurrency, limitAmount };
    if (envelopeModalState.category) {
      updateCategory(envelopeModalState.category.id, payload, limitCtx);
      setToast('Sobre actualizado');
    } else {
      createCategory(payload, limitCtx);
      setToast('Nuevo sobre creado');
    }
  };

  const handleEnvelopeRemove = (categoryId: string) => {
    const res = removeCategory(categoryId);
    setToast(
      res.mode === 'archived'
        ? 'Sobre ocultado (se conservó tu historial)'
        : 'Sobre eliminado',
    );
  };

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
    setTxModalState({ isOpen: true, goalId, type, editingTx: null });
  };

  const handleEditGoalTransaction = (tx: SavingsTransaction) => {
    setTxModalState({ isOpen: true, goalId: tx.goalId, type: tx.type, editingTx: tx });
  };

  const handleEditGoalTxById = (txId: string) => {
    const tx = transactions.find((t) => t.id === txId);
    if (!tx) return;
    handleEditGoalTransaction(tx);
  };

  const handleDeleteTransaction = (txId: string) => {
    const res = deleteTransaction(txId);
    setToast(res.ok ? 'Movimiento eliminado' : res.error);
  };

  const handleEditEntry = (kind: 'income' | 'expense', id: string) => {
    if (kind === 'income') {
      const entry = budget.incomes.find((i) => i.id === id);
      if (!entry) return;
      setEditingEntry({ kind: 'income', entry });
      setQuickModalState({ isOpen: true, mode: 'income' });
    } else {
      const entry = budget.expenses.find((e) => e.id === id);
      if (!entry) return;
      setEditingEntry({ kind: 'expense', entry });
      setQuickModalState({ isOpen: true, mode: 'expense' });
    }
  };

  const toastForExport = (result: ExportResult, okMessage: string) => {
    if (result === 'exported') setToast(okMessage);
  };

  const runExport = async (
    filename: string,
    content: string,
    mime: string,
    okMessage: string,
  ) => {
    try {
      toastForExport(await exportTextFile(filename, content, mime), okMessage);
    } catch {
      setToast('No se pudo exportar el archivo');
    }
  };

  const handleExportJson = () =>
    runExport(
      `mis-metas-backup-${getTodayDateString()}.json`,
      JSON.stringify(exportBackup(), null, 2),
      'application/json',
      'Respaldo JSON listo',
    );

  const handleExportGoalsCsv = () =>
    runExport(
      `mis-metas-movimientos-${getTodayDateString()}.csv`,
      buildTransactionsCsv(goals, transactions),
      'text/csv;charset=utf-8',
      'CSV de metas listo',
    );

  const handleExportBudgetCsv = () =>
    runExport(
      `mis-metas-presupuesto-${getTodayDateString()}.csv`,
      buildBudgetCsv(budget, goals, transactions),
      'text/csv;charset=utf-8',
      'CSV de presupuesto listo',
    );

  const showBottomNav = !selectedGoal;

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      <Header
        theme={theme}
        activeSection={mainSection}
        isDrawerOpen={isDrawerOpen}
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onToggleTheme={toggleTheme}
        onOpenBackup={() => setIsBackupModalOpen(true)}
      />

      <NavigationDrawer
        isOpen={isDrawerOpen}
        activeSection={mainSection}
        activeGoalsCount={totals.counts.active}
        theme={theme}
        onClose={() => setIsDrawerOpen(false)}
        onSelectSection={(sec) => {
          setSelectedGoalId(null);
          setMainSection(sec);
        }}
        onQuickAdd={() => {
          setEditingEntry(null);
          setQuickModalState({
            isOpen: true,
            mode: mainSection === 'goals' ? 'goal' : 'expense',
          });
        }}
        onCreateEnvelope={() => {
          setSelectedGoalId(null);
          setMainSection('budget');
          setEnvelopeModalState({ isOpen: true, category: null, currentLimit: null });
        }}
        onCreateGoal={() => {
          setSelectedGoalId(null);
          setMainSection('goals');
          openCreateGoal();
        }}
        onOpenBackup={() => setIsBackupModalOpen(true)}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto max-w-2xl px-3.5 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-3.5 sm:px-5">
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
            onEditTransaction={handleEditGoalTransaction}
            onDeleteTransaction={handleDeleteTransaction}
          />
        ) : mainSection === 'dashboard' ? (
          <DashboardView
            month={budgetMonth}
            currency={budgetCurrency}
            budget={budget}
            goals={goals}
            transactions={transactions}
            onChangeMonth={setBudgetMonth}
            onChangeCurrency={setBudgetCurrency}
            onOpenQuickEntry={(mode, categoryId) => {
              setEditingEntry(null);
              setQuickModalState({ isOpen: true, mode, categoryId });
            }}
            onGoToBudget={() => setMainSection('budget')}
            onGoToGoals={() => setMainSection('goals')}
          />
        ) : mainSection === 'budget' ? (
          <BudgetView
            month={budgetMonth}
            currency={budgetCurrency}
            budget={budget}
            goals={goals}
            transactions={transactions}
            onChangeMonth={setBudgetMonth}
            onChangeCurrency={setBudgetCurrency}
            onOpenQuickEntry={(mode, categoryId) => {
              setEditingEntry(null);
              setQuickModalState({ isOpen: true, mode, categoryId });
            }}
            onEditEntry={handleEditEntry}
            onEditGoalTx={handleEditGoalTxById}
            onCreateEnvelope={() =>
              setEnvelopeModalState({ isOpen: true, category: null, currentLimit: null })
            }
            onEditEnvelope={(category, currentLimit) =>
              setEnvelopeModalState({ isOpen: true, category, currentLimit })
            }
            onCloneMonth={(fromM, toM) => {
              const count = cloneMonthFrom(fromM, toM);
              setToast(
                count > 0
                  ? `Se trajeron ${count} registros fijos / topes`
                  : 'No faltaba nada por clonar',
              );
            }}
            onDeleteIncome={(id) => {
              deleteIncome(id);
              setToast('Ingreso eliminado');
            }}
            onDeleteExpense={(id) => {
              deleteExpense(id);
              setToast('Gasto eliminado');
            }}
            onDeleteGoalTx={handleDeleteTransaction}
          />
        ) : goals.length === 0 ? (
          <section className="mt-4 rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <PiggyBank className="h-7 w-7" />
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
              Empieza tu primera meta de ahorro
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Registra qué quieres conseguir —una MacBook, un carro o tu fondo de
              emergencia— y conéctalo directo con tu presupuesto mensual.
            </p>
            <button
              type="button"
              onClick={openCreateGoal}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-emerald-600 px-5 text-xs font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-500 active:scale-[0.98] sm:text-sm"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>Crear nueva meta de ahorro</span>
            </button>
          </section>
        ) : (
          <div className="space-y-3.5">
            <DashboardSummary totals={totals} />

            <div className="flex flex-wrap items-center justify-between gap-2">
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
                      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-semibold transition sm:px-2.5 sm:text-xs ${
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

              <button
                type="button"
                onClick={openCreateGoal}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-xs shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-95"
              >
                <Plus className="h-4 w-4" />
                <span>Nueva meta</span>
              </button>
            </div>

            {filteredGoals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400 sm:text-sm">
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
                    onQuickTransaction={(goalId, type) => {
                      if (type === 'deposit') {
                        setEditingEntry(null);
                        setQuickModalState({ isOpen: true, mode: 'goal', goalId });
                      } else {
                        handleOpenTransaction(goalId, type);
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {showBottomNav && (
        <BottomNav
          activeSection={mainSection}
          onSelectSection={(sec) => {
            setSelectedGoalId(null);
            setMainSection(sec);
          }}
          onQuickAdd={() => {
            setEditingEntry(null);
            setQuickModalState({
              isOpen: true,
              mode: mainSection === 'goals' ? 'goal' : 'expense',
            });
          }}
        />
      )}

      <QuickEntryModal
        isOpen={quickModalState.isOpen}
        initialMode={quickModalState.mode}
        editing={editingEntry}
        defaultCurrency={budgetCurrency}
        defaultCategoryId={quickModalState.categoryId}
        defaultGoalId={quickModalState.goalId}
        activePeriodMonth={budgetMonth}
        categories={budget.categories}
        expenses={budget.expenses}
        goals={goals}
        onClose={closeQuickModal}
        onAddExpense={(input) => {
          addExpense(input);
          setBudgetCurrency(input.currency);
          if (input.periodMonth) setBudgetMonth(input.periodMonth);
          setToast('Gasto registrado');
        }}
        onAddIncome={(input) => {
          addIncome(input);
          setBudgetCurrency(input.currency);
          if (input.periodMonth) setBudgetMonth(input.periodMonth);
          setToast('Ingreso registrado');
        }}
        onUpdateExpense={(id, input) => {
          updateExpense(id, input);
          setBudgetCurrency(input.currency);
          if (input.periodMonth) setBudgetMonth(input.periodMonth);
          setToast('Gasto actualizado');
        }}
        onUpdateIncome={(id, input) => {
          updateIncome(id, input);
          setBudgetCurrency(input.currency);
          if (input.periodMonth) setBudgetMonth(input.periodMonth);
          setToast('Ingreso actualizado');
        }}
        onAddGoalDeposit={(input) => {
          const res = addTransaction(input);
          if (res.ok) {
            const goal = goals.find((g) => g.id === input.goalId);
            if (input.budgetPeriodMonth) {
              setBudgetMonth(input.budgetPeriodMonth);
              if (goal) setBudgetCurrency(goal.currency);
            }
            setToast(res.newStatus === 'completed' ? '¡Meta completada!' : 'Abono registrado');
          }
          return res;
        }}
      />

      <EnvelopeFormModal
        isOpen={envelopeModalState.isOpen}
        editingCategory={envelopeModalState.category}
        currentLimit={envelopeModalState.currentLimit}
        hasExpenses={editingEnvelopeHasExpenses}
        month={budgetMonth}
        currency={budgetCurrency}
        onClose={() =>
          setEnvelopeModalState({ isOpen: false, category: null, currentLimit: null })
        }
        onSubmit={handleEnvelopeSubmit}
        onRemove={handleEnvelopeRemove}
      />

      <GoalFormModal
        isOpen={isGoalModalOpen}
        editingGoal={editingGoal}
        hasMovements={editingGoalHasMovements}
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
        editingTx={txModalState.editingTx}
        onClose={() =>
          setTxModalState((prev) => ({ ...prev, isOpen: false, goalId: null, editingTx: null }))
        }
        onSubmit={(input, editingTxId) => {
          const res = editingTxId ? updateTransaction(editingTxId, input) : addTransaction(input);
          if (res.ok) {
            if (editingTxId) {
              setToast('Movimiento actualizado');
            } else if (res.newStatus === 'completed' && input.type === 'deposit') {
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
        budgetEntriesCount={budgetEntriesCount}
        onClose={() => setIsBackupModalOpen(false)}
        onExportJson={handleExportJson}
        onExportGoalsCsv={handleExportGoalsCsv}
        onExportBudgetCsv={handleExportBudgetCsv}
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
          className={`pointer-events-none fixed left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-center text-xs font-semibold text-white shadow-lg dark:bg-emerald-500 dark:text-slate-950 ${
            showBottomNav ? 'bottom-[calc(5.5rem+env(safe-area-inset-bottom))]' : 'bottom-6'
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
