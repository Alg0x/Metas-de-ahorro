import type { AppBackupV1, SavingsData } from '../types/savings';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type BackupParseResult =
  | { ok: true; data: SavingsData }
  | { ok: false; error: string };

export interface SavingsRepository {
  loadAll(): SavingsData;
  saveAll(data: SavingsData): void;
  exportBackup(data: SavingsData): AppBackupV1;
  parseAndValidateBackup(raw: unknown): BackupParseResult;
}
