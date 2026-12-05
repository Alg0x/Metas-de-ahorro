import { describe, expect, it } from 'vitest';
import {
  createEmptyAppState,
  LocalStorageRepository,
  STORAGE_CORRUPT_SNAPSHOT_KEY,
  STORAGE_KEY_V1,
  STORAGE_KEY_V2,
} from '../localStorageRepository';
import type { StorageLike } from '../repository';

class MemoryStorage implements StorageLike {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

describe('LocalStorageRepository (v2 + v1 migration)', () => {
  it('returns empty v2 state when storage is empty and snapshots corrupt JSON safely', () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageRepository(storage);

    expect(repo.loadAll().goals).toEqual([]);
    expect(repo.loadAll().budget.categories.length).toBeGreaterThan(0);

    storage.setItem(STORAGE_KEY_V2, '{corrupt json');
    const recovered = repo.loadAll();
    expect(recovered.goals).toEqual([]);
    expect(storage.getItem(STORAGE_CORRUPT_SNAPSHOT_KEY)).toBe('{corrupt json');
  });

  it('migrates v1 localStorage data into v2 automatically without deleting v1', () => {
    const storage = new MemoryStorage();
    const legacyV1 = {
      goals: [
        {
          id: 'g-mac',
          name: 'MacBook',
          targetAmount: 75000,
          currency: 'DOP',
          category: 'tecnologia',
          color: 'violet',
          status: 'active',
          createdAt: '2026-11-28T10:00:00.000Z',
        },
      ],
      transactions: [
        {
          id: 't-1',
          goalId: 'g-mac',
          type: 'deposit',
          amount: 10000,
          note: 'Primer abono',
          date: '2026-11-28',
          createdAt: '2026-11-28T10:05:00.000Z',
        },
      ],
    };

    storage.setItem(STORAGE_KEY_V1, JSON.stringify(legacyV1));

    const repo = new LocalStorageRepository(storage);
    const loaded = repo.loadAll();

    expect(loaded.version).toBe(2);
    expect(loaded.goals).toHaveLength(1);
    expect(loaded.goals[0].name).toBe('MacBook');
    expect(loaded.transactions).toHaveLength(1);
    expect(loaded.budget.categories.length).toBeGreaterThan(0);

    // v1 key remains intact as safety backup, and v2 key is populated
    expect(storage.getItem(STORAGE_KEY_V1)).not.toBeNull();
    expect(storage.getItem(STORAGE_KEY_V2)).not.toBeNull();
  });

  it('persists and reloads full v2 state (goals + budget) cleanly', () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageRepository(storage);

    const state = createEmptyAppState();
    state.budget.incomes.push({
      id: 'inc-1',
      periodMonth: '2026-12',
      name: 'Quincena',
      amount: 25000,
      currency: 'DOP',
      date: '2026-12-15',
      isFixed: true,
      createdAt: '2026-12-15T10:00:00.000Z',
    });

    repo.saveAll(state);
    expect(repo.loadAll()).toEqual(state);
  });

  it('accepts both v1 and v2 backups and rejects malformed payloads', () => {
    const repo = new LocalStorageRepository(new MemoryStorage());
    const state = createEmptyAppState();
    state.goals.push({
      id: 'g-1',
      name: 'Carro',
      targetAmount: 200000,
      currency: 'DOP',
      category: 'vehiculo',
      color: 'sky',
      status: 'active',
      createdAt: '2026-11-27T10:00:00.000Z',
    });
    state.transactions.push({
      id: 't-1',
      goalId: 'g-1',
      type: 'deposit',
      amount: 10000,
      date: '2026-12-01',
      budgetPeriodMonth: '2026-12',
      createdAt: '2026-12-01T10:05:00.000Z',
    });

    const v2Backup = repo.exportBackup(state);
    expect(v2Backup.version).toBe(2);
    expect(repo.parseAndValidateBackup(v2Backup).ok).toBe(true);

    // Legacy v1 backup compatibility
    const v1Backup = {
      version: 1,
      exportedAt: '2026-11-28T00:00:00.000Z',
      goals: state.goals,
      transactions: state.transactions.map(({ id, goalId, type, amount, date, createdAt }) => ({
        id,
        goalId,
        type,
        amount,
        date,
        createdAt,
      })),
    };
    const parsedV1 = repo.parseAndValidateBackup(v1Backup);
    expect(parsedV1.ok).toBe(true);

    // Reject unsupported version
    expect(repo.parseAndValidateBackup({ ...v2Backup, version: 3 }).ok).toBe(false);

    // Reject expense referencing unknown category
    const badExpense = {
      ...v2Backup,
      budget: {
        ...v2Backup.budget,
        expenses: [
          {
            id: 'e-bad',
            periodMonth: '2026-12',
            categoryId: 'unknown-cat',
            amount: 500,
            currency: 'DOP',
            date: '2026-12-01',
            createdAt: '2026-12-01T00:00:00.000Z',
          },
        ],
      },
    };
    expect(repo.parseAndValidateBackup(badExpense).ok).toBe(false);
  });
});
