import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { format } from 'date-fns';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, replaceAllData } from '../db';
import { createBackup } from '../lib/backup';
import type { Account, Budget, Category, Transaction } from '../types';
import { BudgetsPage } from './BudgetsPage';
import { CategoriesPage } from './CategoriesPage';
import { DashboardPage } from './DashboardPage';
import { ImportPage } from './ImportPage';
import { SettingsPage } from './SettingsPage';
import { TransactionsPage } from './TransactionsPage';

const stamp = { createdAt: '2026-04-01T00:00:00.000Z', updatedAt: '2026-04-01T00:00:00.000Z' };
const today = format(new Date(), 'yyyy-MM-dd');
const settings = [{ id: 'app', defaultCurrency: 'USD', firstRunCompleted: true }];

const usd: Account = {
  id: 'usd', name: 'Dollar Bank', type: 'bank', openingBalance: 100, currency: 'USD', ...stamp
};
const bdt: Account = { ...usd, id: 'bdt', name: 'Taka Bank', openingBalance: 700, currency: 'BDT' };
const food: Category = {
  id: 'food', name: 'Food', kind: 'expense', color: '#d9735f', isDefault: true, ...stamp
};
const salary: Category = { ...food, id: 'salary', name: 'Salary', kind: 'income' };
const budget: Budget = {
  id: 'budget', categoryId: 'food', month: today.slice(0, 7), limit: 50, ...stamp
};

function spend(id: string, accountId: string, amount: number): Transaction {
  return { id, accountId, type: 'expense', amount, categoryId: 'food', date: today, note: '', ...stamp };
}

function seed(data: Partial<Parameters<typeof replaceAllData>[0]>) {
  return replaceAllData({
    accounts: [], transactions: [], categories: [food, salary], budgets: [], settings, ...data
  });
}

// jsdom's File has no text(), which the pages use to read uploads.
function textFile(name: string, content: string, type: string) {
  const file = new File([content], name, { type });
  Object.defineProperty(file, 'text', { value: () => Promise.resolve(content) });
  return file;
}

beforeEach(async () => {
  // jsdom has no ResizeObserver, which the dashboard chart needs.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  await seed({});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('DashboardPage', () => {
  function totalBalance() {
    return screen.getByText('Total balance').parentElement;
  }

  it('shows one currency at a time and lets the user switch', async () => {
    await seed({ accounts: [usd, bdt] });
    render(<DashboardPage />);

    const picker = await screen.findByLabelText('Totals in');
    await waitFor(() => expect(totalBalance()).toHaveTextContent('100.00'));

    await userEvent.selectOptions(picker, 'BDT');
    expect(totalBalance()).toHaveTextContent('700.00');
    expect(totalBalance()).toHaveTextContent('BDT');
  });

  it('still renders when a saved currency code is invalid', async () => {
    await seed({ accounts: [{ ...usd, currency: '12$' }] });
    render(<DashboardPage />);

    await waitFor(() => expect(totalBalance()).toHaveTextContent('12$ 100.00'));
  });
});

describe('BudgetsPage', () => {
  it('only counts spending in the main currency', async () => {
    await seed({
      accounts: [usd, bdt],
      budgets: [budget],
      transactions: [spend('1', 'usd', 20), spend('2', 'bdt', 400)]
    });
    render(<BudgetsPage />);

    expect(await screen.findByText('Used 40.0%')).toBeInTheDocument();
  });
});

describe('TransactionsPage', () => {
  it('clears a category that does not fit the new type', async () => {
    await seed({ accounts: [usd] });
    render(<TransactionsPage />);

    const category = screen.getByLabelText('Category');
    await within(category).findByRole('option', { name: 'Food' });
    await screen.findAllByRole('option', { name: 'Dollar Bank' });
    await userEvent.selectOptions(screen.getByLabelText('Account'), 'usd');
    await userEvent.selectOptions(category, 'food');
    await userEvent.type(screen.getByLabelText('Amount'), '5');
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'income');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Required')).toBeInTheDocument();
    expect(await db.transactions.count()).toBe(0);
  });
});

describe('CategoriesPage', () => {
  it('blocks deleting a category that a budget uses', async () => {
    await seed({ budgets: [budget] });
    render(<CategoriesPage />);

    const row = (await screen.findByText('Food')).closest('tr')!;
    await waitFor(() => expect(row).toHaveTextContent('In use'));
    expect(within(row).getAllByRole('button')[1]).toBeDisabled();
  });

  it('blocks changing a kind that existing transactions rely on', async () => {
    await seed({ accounts: [usd], transactions: [spend('1', 'usd', 5)] });
    render(<CategoriesPage />);

    const row = (await screen.findByText('Food')).closest('tr')!;
    await waitFor(() => expect(row).toHaveTextContent('In use'));
    await userEvent.click(within(row).getByTitle('Edit category'));
    await userEvent.selectOptions(screen.getByLabelText('Kind'), 'income');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(/don't match that kind/)).toBeInTheDocument();
    expect((await db.categories.get('food'))?.kind).toBe('expense');
  });
});

describe('ImportPage', () => {
  it('resets the file picker so the same file can be chosen again', async () => {
    render(<ImportPage />);
    const input = screen.getByLabelText<HTMLInputElement>('Choose a CSV file');

    await userEvent.upload(
      input,
      textFile('a.csv', 'date,amount,type,category,account,note\nbad,1,expense,Food,X,', 'text/csv')
    );

    expect(await screen.findByText(/1 rows need fixes/)).toBeInTheDocument();
    expect(input.files).toHaveLength(0);
  });
});

describe('SettingsPage backup import', () => {
  async function upload(content: string) {
    render(<SettingsPage />);
    await userEvent.upload(
      screen.getByLabelText('Import JSON backup'),
      textFile('backup.json', content, 'application/json')
    );
  }

  const backup = JSON.stringify(
    createBackup({
      accounts: [bdt],
      transactions: [],
      categories: [food],
      budgets: [{ ...budget, categoryId: 'gone' }],
      settings
    })
  );

  it('keeps current data when the user cancels', async () => {
    await seed({ accounts: [usd] });
    const confirm = vi.fn(() => false);
    vi.stubGlobal('confirm', confirm);
    await upload(backup);

    await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
    expect((await db.accounts.toArray()).map((account) => account.id)).toEqual(['usd']);
  });

  it('replaces data and reports skipped budgets when confirmed', async () => {
    await seed({ accounts: [usd] });
    vi.stubGlobal('confirm', () => true);
    await upload(backup);

    expect(await screen.findByText(/no longer exists: 1/)).toBeInTheDocument();
    expect((await db.accounts.toArray()).map((account) => account.id)).toEqual(['bdt']);
    expect(await db.budgets.count()).toBe(0);
  });

  it('keeps current data when saving the backup fails', async () => {
    await seed({ accounts: [usd] });
    vi.stubGlobal('confirm', () => true);
    await upload(
      JSON.stringify(
        createBackup({ accounts: [bdt, bdt], transactions: [], categories: [], budgets: [], settings })
      )
    );

    expect(await screen.findByText(/current data wasn't changed/)).toBeInTheDocument();
    expect((await db.accounts.toArray()).map((account) => account.id)).toEqual(['usd']);
  });
});
