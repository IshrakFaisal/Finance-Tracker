import type { ZodError } from 'zod';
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

/** Summarizes what is wrong with a backup without listing every row of a badly damaged file. */
export function describeBackupErrors(error: ZodError, limit = 3) {
  const problems = [
    ...new Set(
      error.issues.map((issue) => {
        const location = issue.path.filter((part) => part !== 'data').join(' ');
        return location ? `${location}: ${issue.message}` : issue.message;
      })
    )
  ];
  const shown = problems.slice(0, limit).join('; ');
  const hiddenCount = problems.length - limit;

  return `This backup can't be imported. ${shown}${hiddenCount > 0 ? `; and ${hiddenCount} more` : ''}`;
}

/**
 * Older versions left budgets behind when their category was deleted, so otherwise good
 * backups can contain them. They are unusable, so leave them out instead of rejecting the file.
 */
export function removeOrphanedBudgets(data: BackupData['data']) {
  const categoryIds = new Set(data.categories.map((category) => category.id));
  const budgets = data.budgets.filter((budget) => categoryIds.has(budget.categoryId));

  return {
    data: { ...data, budgets },
    removedCount: data.budgets.length - budgets.length
  };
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
