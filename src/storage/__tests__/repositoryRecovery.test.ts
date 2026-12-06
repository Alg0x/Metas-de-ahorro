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
  store = new Map<string, string>();
  failWrites = false;

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('QuotaExceededError');
    this.store.set(key, value);
  }
}

const goal = {
  id: 'g1',
  name: 'MacBook',
  targetAmount: 75000,
  currency: 'DOP',
  category: 'tecnologia',
  color: 'violet',
  status: 'active',
  createdAt: '2026-11-28T10:00:00.000Z',
};

const deposit = {
  id: 't1',
  goalId: 'g1',
  type: 'deposit',
  amount: 10000,
  date: '2026-11-28',
  createdAt: '2026-11-28T10:05:00.000Z',
};

describe('repository recovery and safety nets', () => {
  it('rescues goals from v1 when the v2 payload is corrupt and keeps a snapshot', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY_V1, JSON.stringify({ goals: [goal], transactions: [deposit] }));
    storage.setItem(STORAGE_KEY_V2, '{broken');

    const repo = new LocalStorageRepository(storage);
    const loaded = repo.loadAll();

    expect(loaded.goals).toHaveLength(1);
    expect(loaded.transactions).toHaveLength(1);
    expect(storage.getItem(STORAGE_CORRUPT_SNAPSHOT_KEY)).toBe('{broken');
    expect(repo.consumeLoadNotice()).toMatch(/recuperaron|dañados/i);
    // The notice is one-shot.
    expect(repo.consumeLoadNotice()).toBeNull();
  });

  it('keeps a rescue copy when valid JSON loses records during sanitizing', () => {
    const storage = new MemoryStorage();
    const raw = JSON.stringify({
      version: 2,
      goals: [goal, { id: 'bad' }],
      transactions: [deposit],
      budget: createEmptyAppState().budget,
    });
    storage.setItem(STORAGE_KEY_V2, raw);

    const repo = new LocalStorageRepository(storage);
    const loaded = repo.loadAll();

    expect(loaded.goals).toHaveLength(1);
    expect(storage.getItem(STORAGE_CORRUPT_SNAPSHOT_KEY)).toBe(raw);
    expect(repo.consumeLoadNotice()).not.toBeNull();
  });

  it('rotates the previous snapshot instead of overwriting it', () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_CORRUPT_SNAPSHOT_KEY, 'old-snapshot');
    storage.setItem(STORAGE_KEY_V2, '{new-broken');

    new LocalStorageRepository(storage).loadAll();

    expect(storage.getItem(STORAGE_CORRUPT_SNAPSHOT_KEY)).toBe('{new-broken');
    expect(storage.getItem(`${STORAGE_CORRUPT_SNAPSHOT_KEY}_prev`)).toBe('old-snapshot');
  });

  it('reconciles goal status with the ledger on load', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      STORAGE_KEY_V2,
      JSON.stringify({
        version: 2,
        goals: [{ ...goal, status: 'completed' }],
        transactions: [deposit],
        budget: createEmptyAppState().budget,
      }),
    );
    const loaded = new LocalStorageRepository(storage).loadAll();
    expect(loaded.goals[0].status).toBe('active');
  });

  it('rejects imports that would leave a goal with a negative balance', () => {
    const repo = new LocalStorageRepository(new MemoryStorage());
    const res = repo.parseAndValidateBackup({
      version: 1,
      exportedAt: '2026-11-28T00:00:00.000Z',
      goals: [goal],
      transactions: [{ ...deposit, type: 'withdrawal', amount: 5000 }],
    });
    expect(res.ok).toBe(false);
  });

  it('rejects malformed dates in imports', () => {
    const repo = new LocalStorageRepository(new MemoryStorage());
    const res = repo.parseAndValidateBackup({
      version: 1,
      exportedAt: '2026-11-28T00:00:00.000Z',
      goals: [goal],
      transactions: [{ ...deposit, date: '15/12/2026' }],
    });
    expect(res.ok).toBe(false);
  });

  it('reports a failed write instead of throwing', () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageRepository(storage);
    expect(repo.saveAll(createEmptyAppState())).toBe(true);
    storage.failWrites = true;
    expect(repo.saveAll(createEmptyAppState())).toBe(false);
  });

  it('does not re-write v2 on a plain load (no clobbering at mount)', () => {
    const storage = new MemoryStorage();
    const raw = JSON.stringify({ ...createEmptyAppState(), goals: [goal], transactions: [deposit] });
    storage.setItem(STORAGE_KEY_V2, raw);
    new LocalStorageRepository(storage).loadAll();
    expect(storage.getItem(STORAGE_KEY_V2)).toBe(raw);
  });

  it('persists custom envelopes with note, new icons, and allows zero active envelopes', () => {
    const storage = new MemoryStorage();
    const repo = new LocalStorageRepository(storage);
    const customState = createEmptyAppState();
    customState.budget.categories = [
      {
        id: 'mascota-1',
        name: 'Mascota',
        icon: 'paw',
        color: 'emerald',
        note: 'Comida y veterinario',
      },
    ];
    repo.saveAll(customState);
    const loaded = repo.loadAll();
    expect(loaded.budget.categories).toHaveLength(1);
    expect(loaded.budget.categories[0].note).toBe('Comida y veterinario');
    expect(loaded.budget.categories[0].icon).toBe('paw');

    // Removing all envelopes stays empty instead of re-seeding defaults.
    customState.budget.categories = [];
    repo.saveAll(customState);
    expect(repo.loadAll().budget.categories).toHaveLength(0);
  });
});
