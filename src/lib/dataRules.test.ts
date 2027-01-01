import { describe, expect, it } from 'vitest';
import type { Account, BackupData, Category, Transaction } from '../types';
import { createBackup, describeBackupErrors, removeOrphanedBudgets, validateBackup } from './backup';
import {
  calculateTotalBalance,
  filterByCurrency,
  getPrimaryCurrency,
  listCurrencies
} from './calculations';
import { parseCsv, validateCsvRows } from './csv';
import { formatCurrency } from './format';
import { accountSchema, settingsSchema } from './validation';

const stamp = { createdAt: '2026-04-01T00:00:00.000Z', updatedAt: '2026-04-01T00:00:00.000Z' };

function makeAccount(id: string, currency: string, openingBalance = 0): Account {
  return { id, name: id, type: 'bank', openingBalance, currency, ...stamp };
}

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx',
    accountId: 'usd',
    type: 'expense',
    amount: 10,
    categoryId: 'food',
    date: '2026-04-02',
    note: '',
    ...stamp,
    ...overrides
  };
}

const food: Category = {
  id: 'food',
  name: 'Food',
  kind: 'expense',
  color: '#d9735f',
  isDefault: true,
  ...stamp
};

function makeBackup(overrides: Partial<BackupData['data']> = {}) {
  return createBackup({
    accounts: [makeAccount('usd', 'USD')],
    transactions: [makeTransaction()],
    categories: [food],
    budgets: [],
    settings: [],
    ...overrides
  });
}

describe('currency codes', () => {
  it.each(['12$', 'US', 'U D', ''])('rejects %j', (code) => {
    expect(settingsSchema.safeParse({ defaultCurrency: code }).success).toBe(false);
    expect(
      accountSchema.safeParse({ name: 'A', type: 'bank', openingBalance: 0, currency: code }).success
    ).toBe(false);
  });

  it('accepts and uppercases a valid code', () => {
    expect(settingsSchema.parse({ defaultCurrency: ' bdt ' }).defaultCurrency).toBe('BDT');
  });

  it('formats an invalid code that is already saved instead of throwing', () => {
    expect(formatCurrency(5, '12$')).toBe('12$ 5.00');
  });
});

describe('mixed currencies', () => {
  const accounts = [makeAccount('usd', 'USD', 100), makeAccount('bdt', 'BDT', 100)];
  const transactions = [
    makeTransaction({ id: '1', accountId: 'usd', amount: 10 }),
    makeTransaction({ id: '2', accountId: 'bdt', amount: 40 })
  ];

  it('totals each currency separately', () => {
    const usd = filterByCurrency(accounts, transactions, 'USD');
    const bdt = filterByCurrency(accounts, transactions, 'BDT');

    expect(listCurrencies(accounts)).toEqual(['BDT', 'USD']);
    expect(calculateTotalBalance(usd.accounts, usd.transactions)).toBe(90);
    expect(calculateTotalBalance(bdt.accounts, bdt.transactions)).toBe(60);
  });

  it('prefers the default currency only when an account uses it', () => {
    expect(getPrimaryCurrency(accounts, 'BDT')).toBe('BDT');
    expect(getPrimaryCurrency(accounts, 'EUR')).toBe('USD');
    expect(getPrimaryCurrency([], 'EUR')).toBe('EUR');
  });
});

describe('category kinds in CSV imports', () => {
  it('rejects income in an expense-only category', () => {
    const { data } = parseCsv('date,amount,type,category,account,note\n2026-04-01,10,income,Food,usd,');
    const [row] = validateCsvRows(data, [makeAccount('usd', 'USD')], [food]);

    expect(row?.errors).toEqual(["Category Food can't be used for income"]);
    expect(row?.transaction).toBeUndefined();
  });
});

describe('backup contents', () => {
  it('accepts a complete backup', () => {
    expect(validateBackup(makeBackup()).success).toBe(true);
  });

  it.each([
    ['an invalid date', { transactions: [makeTransaction({ date: 'not-a-date' })] }, 'Date must be valid'],
    ['a missing account', { accounts: [] }, "account that isn't in the backup"],
    ['a missing category', { categories: [] }, "category that isn't in the backup"],
    ['a bad currency', { accounts: [makeAccount('usd', '12$')] }, '3-letter currency code']
  ])('rejects %s and explains why', (_name, overrides, message) => {
    const result = validateBackup(makeBackup(overrides));

    expect(result.success).toBe(false);
    if (!result.success) expect(describeBackupErrors(result.error)).toContain(message);
  });

  it('limits how many problems it lists', () => {
    const transactions = Array.from({ length: 50 }, (_, index) =>
      makeTransaction({ id: String(index), date: 'bad' })
    );
    const result = validateBackup(makeBackup({ transactions }));

    expect(result.success).toBe(false);
    if (!result.success) expect(describeBackupErrors(result.error)).toMatch(/and 47 more$/);
  });

  it('skips only budgets whose category was deleted', () => {
    const budget = { id: 'kept', categoryId: 'food', month: '2026-04', limit: 5, ...stamp };
    const backup = makeBackup({ budgets: [budget, { ...budget, id: 'orphan', categoryId: 'gone' }] });
    const result = validateBackup(backup);

    expect(result.success).toBe(true);
    const cleaned = removeOrphanedBudgets(backup.data);
    expect(cleaned.data.budgets).toEqual([budget]);
    expect(cleaned.removedCount).toBe(1);
  });
});
