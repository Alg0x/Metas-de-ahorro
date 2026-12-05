import type { AppBackupV2, AppStateV2 } from '../types/savings';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type BackupParseResult =
  | { ok: true; data: AppStateV2 }
  | { ok: false; error: string };

export interface SavingsRepository {
  loadAll(): AppStateV2;
  /** Returns false when the write failed (e.g. storage quota exceeded). */
  saveAll(data: AppStateV2): boolean;
  exportBackup(data: AppStateV2): AppBackupV2;
  parseAndValidateBackup(raw: unknown): BackupParseResult;
  /** One-shot message describing any data recovery performed by the last loadAll(). */
  consumeLoadNotice(): string | null;
}
