import { describe, expect, it } from 'vitest';
import {
  calculateAccountBalance,
  calculateBudgetUsage,
  calculateMonthlySummary
} from './calculations';
import type { Account, Budget, Transaction } from '../types';

const account: Account = {
  id: 'account-1',
  name: 'Main Bank',
  type: 'bank',
  openingBalance: 500,
  currency: 'USD',
  createdAt: '2026-04-01T00:00:00.000Z',
  updatedAt: '2026-04-01T00:00:00.000Z'
};

const transactions: Transaction[] = [
  {
    id: 'tx-1',
    accountId: 'account-1',
    type: 'income',
    amount: 1000,
    categoryId: 'salary',
    date: '2026-04-03',
    note: '',
    createdAt: '2026-04-03T00:00:00.000Z',
    updatedAt: '2026-04-03T00:00:00.000Z'
  },
  {
    id: 'tx-2',
    accountId: 'account-1',
    type: 'expense',
    amount: 250,
    categoryId: 'food',
    date: '2026-04-04',
    note: '',
    createdAt: '2026-04-04T00:00:00.000Z',
    updatedAt: '2026-04-04T00:00:00.000Z'
  },
  {
    id: 'tx-3',
    accountId: 'account-1',
    type: 'expense',
    amount: 40,
    categoryId: 'food',
    date: '2026-05-01',
    note: '',
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z'
  }
];

describe('finance calculations', () => {
  it('calculates account balance from opening balance, income, and expenses', () => {
    expect(calculateAccountBalance(account, transactions)).toBe(1210);
  });

  it('calculates monthly income, expenses, and savings rate', () => {
    expect(calculateMonthlySummary(transactions, new Date('2026-04-15'))).toEqual({
      monthlyIncome: 1000,
      monthlyExpenses: 250,
      savingsRate: 75
    });
  });

  it('calculates budget usage for the budget month only', () => {
    const budget: Budget = {
      id: 'budget-1',
      categoryId: 'food',
      month: '2026-04',
      limit: 300,
      createdAt: '2026-04-01T00:00:00.000Z',
      updatedAt: '2026-04-01T00:00:00.000Z'
    };

    expect(calculateBudgetUsage(budget, transactions)).toEqual({
      budget,
      spent: 250,
      remaining: 50,
      percentageUsed: 83.33333333333334
    });
  });
});
