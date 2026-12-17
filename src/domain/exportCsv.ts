import type { BudgetData } from '../types/budget';
import type { SavingsGoal, SavingsTransaction } from '../types/savings';

/**
 * Neutralizes spreadsheet formula injection: text starting with = + - @ (or tab/CR)
 * would be evaluated by Excel/LibreOffice, so it is prefixed with an apostrophe.
 */
export function sanitizeCsvText(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Build a UTF-8 BOM CSV ledger of all savings goal transactions ordered newest first. */
export function buildTransactionsCsv(
  goals: readonly SavingsGoal[],
  transactions: readonly SavingsTransaction[],
): string {
  const goalMap = new Map<string, SavingsGoal>();
  for (const goal of goals) {
    goalMap.set(goal.id, goal);
  }

  const sorted = [...transactions].sort((a, b) => {
    const dateDiff = b.date.localeCompare(a.date);
    if (dateDiff !== 0) return dateDiff;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const rows: string[] = ['Fecha,Meta,Moneda,Tipo,Monto,MesPresupuesto,Nota'];

  for (const tx of sorted) {
    const goal = goalMap.get(tx.goalId);
    const cells = [
      tx.date,
      sanitizeCsvText(goal?.name ?? 'Meta eliminada'),
      goal?.currency ?? 'DOP',
      tx.type === 'deposit' ? 'Abono' : 'Retiro',
      tx.amount.toFixed(2),
      tx.budgetPeriodMonth ?? '',
      sanitizeCsvText(tx.note ?? ''),
    ];
    rows.push(cells.map(escapeCsvCell).join(','));
  }

  return `\uFEFF${rows.join('\n')}`;
}

/** Build a UTF-8 BOM CSV ledger of all budget incomes, expenses, and goal allocations. */
export function buildBudgetCsv(
  budget: BudgetData,
  goals: readonly SavingsGoal[],
  transactions: readonly SavingsTransaction[],
): string {
  const categoryMap = new Map(budget.categories.map((c) => [c.id, c.name]));
  const goalMap = new Map(goals.map((g) => [g.id, g]));

  interface CsvRow {
    date: string;
    createdAt: string;
    period: string;
    kind: string;
    flow: string;
    categoryOrSource: string;
    concept: string;
    currency: string;
    amount: string;
    isFixed: string;
    note: string;
  }

  const items: CsvRow[] = [];

  for (const inc of budget.incomes) {
    items.push({
      date: inc.date,
      createdAt: inc.createdAt,
      period: inc.periodMonth,
      kind: 'Ingreso',
      flow: 'Entrada',
      categoryOrSource: inc.name,
      concept: '',
      currency: inc.currency,
      amount: inc.amount.toFixed(2),
      isFixed: inc.isFixed ? 'Sí' : 'No',
      note: inc.note ?? '',
    });
  }

  for (const exp of budget.expenses) {
    items.push({
      date: exp.date,
      createdAt: exp.createdAt,
      period: exp.periodMonth,
      kind: 'Gasto',
      flow: 'Salida',
      categoryOrSource: categoryMap.get(exp.categoryId) ?? exp.categoryId,
      concept: exp.concept ?? '',
      currency: exp.currency,
      amount: exp.amount.toFixed(2),
      isFixed: exp.isFixed ? 'Sí' : 'No',
      note: exp.note ?? '',
    });
  }

  for (const tx of transactions) {
    if (!tx.budgetPeriodMonth) continue;
    const goal = goalMap.get(tx.goalId);
    if (!goal) continue;
    items.push({
      date: tx.date,
      createdAt: tx.createdAt,
      period: tx.budgetPeriodMonth,
      kind: tx.type === 'deposit' ? 'Ahorro a Meta' : 'Retiro desde Meta',
      flow: tx.type === 'deposit' ? 'Salida' : 'Entrada',
      categoryOrSource: goal.name,
      concept: '',
      currency: goal.currency,
      amount: tx.amount.toFixed(2),
      isFixed: 'No',
      note: tx.note ?? '',
    });
  }

  items.sort((a, b) => {
    const d = b.date.localeCompare(a.date);
    if (d !== 0) return d;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const rows: string[] = [
    'Fecha,Periodo,Tipo,Flujo,Sobre_o_Meta,Concepto,Moneda,Monto,Fijo,Nota',
  ];
  for (const item of items) {
    rows.push(
      [
        item.date,
        item.period,
        item.kind,
        item.flow,
        sanitizeCsvText(item.categoryOrSource),
        sanitizeCsvText(item.concept),
        item.currency,
        item.amount,
        item.isFixed,
        sanitizeCsvText(item.note),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return `\uFEFF${rows.join('\n')}`;
}
