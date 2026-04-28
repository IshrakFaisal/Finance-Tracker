import { describe, expect, it } from 'vitest';
import { parseCsv, validateCsvRows } from './csv';
import type { Account, Category } from '../types';

const account: Account = {
  id: 'account-1',
  name: 'Main Bank',
  type: 'bank',
  openingBalance: 0,
  currency: 'USD',
  createdAt: '2026-04-01T00:00:00.000Z',
  updatedAt: '2026-04-01T00:00:00.000Z'
};

const categories: Category[] = [
  {
    id: 'salary',
    name: 'Salary',
    kind: 'income',
    color: '#3f8f5f',
    isDefault: true,
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt: '2026-04-01T00:00:00.000Z'
  },
  {
    id: 'food',
    name: 'Food',
    kind: 'expense',
    color: '#d9735f',
    isDefault: true,
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt: '2026-04-01T00:00:00.000Z'
  }
];

describe('CSV validation', () => {
  it('creates preview transactions for valid rows', () => {
    const parsed = parseCsv('date,amount,type,category,account,note\n2026-04-01,100,income,Salary,Main Bank,Pay');
    const rows = validateCsvRows(parsed.data, [account], categories);

    expect(rows[0]?.errors).toEqual([]);
    expect(rows[0]?.transaction).toMatchObject({
      accountId: 'account-1',
      categoryId: 'salary',
      amount: 100,
      type: 'income'
    });
  });

  it('reports row-level errors and blocks invalid data', () => {
    const parsed = parseCsv('date,amount,type,category,account,note\nbad,-4,transfer,Missing,Unknown,Nope');
    const rows = validateCsvRows(parsed.data, [account], categories);

    expect(rows[0]?.transaction).toBeUndefined();
    expect(rows[0]?.errors).toEqual([
      'Date must be valid',
      'Amount must be positive',
      'Type must be income or expense',
      'Account not found: Unknown',
      'Category not found: Missing'
    ]);
  });
});
