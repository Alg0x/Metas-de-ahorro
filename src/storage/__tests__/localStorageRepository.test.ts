import { describe, expect, it } from 'vitest';
import { LocalStorageRepository, STORAGE_KEY } from '../localStorageRepository';
import type { StorageLike } from '../repository';
import type { SavingsData } from '../../types/savings';

class MemoryStorage implements StorageLike {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

describe('LocalStorageRepository', () => {
  it('returns empty data when storage is empty or corrupted', () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageRepository(storage);

    expect(repo.loadAll()).toEqual({ goals: [], transactions: [] });

    storage.setItem(STORAGE_KEY, '{corrupt json');
    expect(repo.loadAll()).toEqual({ goals: [], transactions: [] });
  });

  it('persists and reloads goals and transactions cleanly', () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageRepository(storage);

    const payload: SavingsData = {
      goals: [
        {
          id: 'g-1',
          name: 'Fondo de emergencia',
          targetAmount: 50000,
          currency: 'DOP',
          category: 'emergencia',
          color: 'emerald',
          status: 'active',
          createdAt: '2026-11-27T10:00:00.000Z',
        },
      ],
      transactions: [
        {
          id: 't-1',
          goalId: 'g-1',
          type: 'deposit',
          amount: 5000,
          note: 'Inicio',
          date: '2026-11-27',
          createdAt: '2026-11-27T10:05:00.000Z',
        },
      ],
    };

    repo.saveAll(payload);
    expect(repo.loadAll()).toEqual(payload);
  });

  it('validates v1 backups and rejects malformed payloads', () => {
    const repo = new LocalStorageRepository(new MemoryStorage());
    const validBackup = repo.exportBackup({
      goals: [
        {
          id: 'g-1',
          name: 'Carro',
          targetAmount: 200000,
          currency: 'DOP',
          category: 'vehiculo',
          color: 'sky',
          status: 'active',
          createdAt: '2026-11-27T10:00:00.000Z',
        },
      ],
      transactions: [
        {
          id: 't-1',
          goalId: 'g-1',
          type: 'deposit',
          amount: 10000,
          date: '2026-11-27',
          createdAt: '2026-11-27T10:05:00.000Z',
        },
      ],
    });

    const okResult = repo.parseAndValidateBackup(validBackup);
    expect(okResult.ok).toBe(true);

    const badVersion = repo.parseAndValidateBackup({ ...validBackup, version: 2 });
    expect(badVersion.ok).toBe(false);

    const orphanTx = repo.parseAndValidateBackup({
      ...validBackup,
      transactions: [
        {
          ...validBackup.transactions[0],
          goalId: 'non-existent',
        },
      ],
    });
    expect(orphanTx.ok).toBe(false);

    const negativeTx = repo.parseAndValidateBackup({
      ...validBackup,
      transactions: [
        {
          ...validBackup.transactions[0],
          amount: -100,
        },
      ],
    });
    expect(negativeTx.ok).toBe(false);
  });
});
