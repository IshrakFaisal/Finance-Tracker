import Dexie, { type Table } from 'dexie';
import { makeDefaultCategories } from './constants';
import type { Account, AppSettings, Budget, Category, Transaction } from './types';

export class FinanceDatabase extends Dexie {
  accounts!: Table<Account, string>;
  transactions!: Table<Transaction, string>;
  categories!: Table<Category, string>;
  budgets!: Table<Budget, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('offlineFinanceTracker');

    this.version(1).stores({
      accounts: 'id, name, type, currency, createdAt',
      transactions: 'id, accountId, type, categoryId, date, createdAt',
      categories: 'id, name, kind, isDefault',
      budgets: 'id, categoryId, month, &[categoryId+month]',
      settings: 'id'
    });
  }
}

export const db = new FinanceDatabase();

export async function initializeDatabase(database = db) {
  const [categoryCount, settingsCount] = await Promise.all([
    database.categories.count(),
    database.settings.count()
  ]);

  if (categoryCount === 0) {
    await database.categories.bulkAdd(makeDefaultCategories());
  }

  if (settingsCount === 0) {
    await database.settings.add({
      id: 'app',
      defaultCurrency: 'USD',
      firstRunCompleted: true
    });
  }
}

export async function replaceAllData(
  data: {
    accounts: Account[];
    transactions: Transaction[];
    categories: Category[];
    budgets: Budget[];
    settings: AppSettings[];
  },
  database = db
) {
  await database.transaction(
    'rw',
    [
      database.accounts,
      database.transactions,
      database.categories,
      database.budgets,
      database.settings
    ],
    async () => {
      await Promise.all([
        database.accounts.clear(),
        database.transactions.clear(),
        database.categories.clear(),
        database.budgets.clear(),
        database.settings.clear()
      ]);

      await Promise.all([
        database.accounts.bulkAdd(data.accounts),
        database.transactions.bulkAdd(data.transactions),
        database.categories.bulkAdd(data.categories),
        database.budgets.bulkAdd(data.budgets),
        database.settings.bulkAdd(data.settings.length ? data.settings : [
          { id: 'app', defaultCurrency: 'USD', firstRunCompleted: true }
        ])
      ]);
    }
  );
}
