import type { BackupData } from '../types';
import { backupSchema } from './validation';

export function createBackup(data: BackupData['data']): BackupData {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data
  };
}

export function validateBackup(input: unknown) {
  return backupSchema.safeParse(input);
}

export function downloadTextFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
