import Papa from 'papaparse';
import { isValid, parseISO } from 'date-fns';
import type { Account, Category, Transaction } from '../types';
import { categoryAllowsType } from './validation';

export interface CsvValidationRow {
  rowNumber: number;
  raw: Record<string, string>;
  errors: string[];
  transaction?: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;
}

const requiredColumns = ['date', 'amount', 'type', 'category', 'account', 'note'];

function normalize(value: unknown) {
  return String(value ?? '').trim();
}

export function parseCsv(text: string) {
  return Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim().toLowerCase()
  });
}

export function validateCsvRows(
  rows: Record<string, string>[],
  accounts: Account[],
  categories: Category[]
): CsvValidationRow[] {
  const accountByName = new Map(accounts.map((account) => [account.name.toLowerCase(), account]));
  const categoryByName = new Map(
    categories.map((category) => [category.name.toLowerCase(), category])
  );

  return rows.map((raw, index) => {
    const errors: string[] = [];
    const missingColumns = requiredColumns.filter((column) => !(column in raw));

    if (missingColumns.length) {
      errors.push(`Missing columns: ${missingColumns.join(', ')}`);
    }

    const date = normalize(raw.date);
    const amount = Number(normalize(raw.amount));
    const type = normalize(raw.type).toLowerCase();
    const transactionType = type === 'income' || type === 'expense' ? type : undefined;
    const accountName = normalize(raw.account);
    const categoryName = normalize(raw.category);
    const note = normalize(raw.note);
    const account = accountByName.get(accountName.toLowerCase());
    const category = categoryByName.get(categoryName.toLowerCase());

    if (!date || !isValid(parseISO(date))) errors.push('Date must be valid');
    if (!Number.isFinite(amount) || amount <= 0) errors.push('Amount must be positive');
    if (!transactionType) {
      errors.push('Type must be income or expense');
    }
    if (!account) errors.push(`Account not found: ${accountName || '(blank)'}`);
    if (!category) errors.push(`Category not found: ${categoryName || '(blank)'}`);
    if (category && transactionType && !categoryAllowsType(category.kind, transactionType)) {
      errors.push(`Category ${category.name} can't be used for ${transactionType}`);
    }

    let transaction: CsvValidationRow['transaction'];
    if (errors.length === 0 && account && category && transactionType) {
      transaction = {
        accountId: account.id,
        type: transactionType,
        amount,
        categoryId: category.id,
        date,
        note
      };
    }

    return {
      rowNumber: index + 2,
      raw,
      errors,
      transaction
    };
  });
}

export function makeTransactionsFromCsvRows(rows: CsvValidationRow[]): Transaction[] {
  const timestamp = new Date().toISOString();

  return rows
    .filter((row): row is CsvValidationRow & {
      transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;
    } => Boolean(row.transaction) && row.errors.length === 0)
    .map((row) => ({
      id: crypto.randomUUID(),
      createdAt: timestamp,
      updatedAt: timestamp,
      ...row.transaction
    }));
}

export function transactionsToCsv(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[]
) {
  const accountNames = new Map(accounts.map((account) => [account.id, account.name]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));

  return Papa.unparse(
    transactions.map((transaction) => ({
      date: transaction.date,
      amount: transaction.amount,
      type: transaction.type,
      category: categoryNames.get(transaction.categoryId) ?? '',
      account: accountNames.get(transaction.accountId) ?? '',
      note: transaction.note
    }))
  );
}
