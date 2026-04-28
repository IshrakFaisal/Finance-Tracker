import type { AccountType, Category } from './types';

const now = () => new Date().toISOString();

export const accountTypes: Array<{ value: AccountType; label: string }> = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'credit-card', label: 'Credit card' },
  { value: 'mobile-wallet', label: 'Mobile wallet' },
  { value: 'other', label: 'Other' }
];

export const defaultCategorySeeds: Array<Pick<Category, 'name' | 'kind' | 'color'>> = [
  { name: 'Food', kind: 'expense', color: '#d9735f' },
  { name: 'Transport', kind: 'expense', color: '#4472a8' },
  { name: 'Rent', kind: 'expense', color: '#8d6e63' },
  { name: 'Utilities', kind: 'expense', color: '#6a8f75' },
  { name: 'Shopping', kind: 'expense', color: '#c77d9f' },
  { name: 'Health', kind: 'expense', color: '#2f9c95' },
  { name: 'Education', kind: 'expense', color: '#6f6bb8' },
  { name: 'Entertainment', kind: 'expense', color: '#c99a2e' },
  { name: 'Salary', kind: 'income', color: '#3f8f5f' },
  { name: 'Freelance', kind: 'income', color: '#3b7ea1' },
  { name: 'Other', kind: 'both', color: '#7b8492' }
];

export function makeDefaultCategories(): Category[] {
  const timestamp = now();

  return defaultCategorySeeds.map((category) => ({
    id: crypto.randomUUID(),
    isDefault: true,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...category
  }));
}

export const sampleCsv = `date,amount,type,category,account,note
2026-04-01,1200,income,Salary,Main Bank,Paycheck
2026-04-02,35.5,expense,Food,Main Bank,Lunch`;
