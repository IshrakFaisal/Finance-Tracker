export type AccountType = 'cash' | 'bank' | 'credit-card' | 'mobile-wallet' | 'other';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type CategoryKind = 'income' | 'expense' | 'both';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  month: string;
  limit: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: string;
  defaultCurrency: string;
  firstRunCompleted: boolean;
}

export interface BudgetUsage {
  budget: Budget;
  spent: number;
  remaining: number;
  percentageUsed: number;
}

export interface BackupData {
  version: 1;
  exportedAt: string;
  data: {
    accounts: Account[];
    transactions: Transaction[];
    categories: Category[];
    budgets: Budget[];
    settings: AppSettings[];
  };
}
