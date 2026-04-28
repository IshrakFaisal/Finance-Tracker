import { describe, expect, it } from 'vitest';
import { createBackup, validateBackup } from './backup';

describe('backup validation', () => {
  it('accepts a valid backup payload', () => {
    const backup = createBackup({
      accounts: [],
      transactions: [],
      categories: [],
      budgets: [],
      settings: [{ id: 'app', defaultCurrency: 'USD', firstRunCompleted: true }]
    });

    expect(validateBackup(backup).success).toBe(true);
  });

  it('rejects invalid backup payloads', () => {
    expect(validateBackup({ version: 2, data: {} }).success).toBe(false);
  });
});
