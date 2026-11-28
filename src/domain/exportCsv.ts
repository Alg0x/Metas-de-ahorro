import type { SavingsGoal, SavingsTransaction } from '../types/savings';

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Build a UTF-8 BOM CSV ledger of all transactions ordered newest first. */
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

  const rows: string[] = ['Fecha,Meta,Moneda,Tipo,Monto,Nota'];

  for (const tx of sorted) {
    const goal = goalMap.get(tx.goalId);
    const cells = [
      tx.date,
      goal?.name ?? 'Meta eliminada',
      goal?.currency ?? 'DOP',
      tx.type === 'deposit' ? 'Abono' : 'Retiro',
      tx.amount.toFixed(2),
      tx.note ?? '',
    ];
    rows.push(cells.map(escapeCsvCell).join(','));
  }

  return `\uFEFF${rows.join('\n')}`;
}
