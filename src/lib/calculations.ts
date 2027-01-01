import { endOfMonth, isWithinInterval, parseISO, startOfMonth } from 'date-fns';
import type { Account, Budget, BudgetUsage, Category, Transaction } from '../types';

export function calculateAccountBalance(account: Account, transactions: Transaction[]) {
  return transactions
    .filter((transaction) => transaction.accountId === account.id)
    .reduce((balance, transaction) => {
      if (transaction.type === 'income') return balance + transaction.amount;
      if (transaction.type === 'expense') return balance - transaction.amount;
      return balance;
    }, account.openingBalance);
}

export function calculateAccountBalances(accounts: Account[], transactions: Transaction[]) {
  return accounts.map((account) => ({
    account,
    balance: calculateAccountBalance(account, transactions)
  }));
}

export function calculateTotalBalance(accounts: Account[], transactions: Transaction[]) {
  return calculateAccountBalances(accounts, transactions).reduce(
    (total, item) => total + item.balance,
    0
  );
}

export function listCurrencies(accounts: Account[]) {
  return [...new Set(accounts.map((account) => account.currency))].sort();
}

/** The default currency if any account uses it, otherwise the first account's currency. */
export function getPrimaryCurrency(accounts: Account[], defaultCurrency = 'USD') {
  const usesDefault = accounts.some((account) => account.currency === defaultCurrency);
  return usesDefault ? defaultCurrency : (accounts[0]?.currency ?? defaultCurrency);
}

/** Amounts in different currencies can't be added together, so totals must use one at a time. */
export function filterByCurrency(
  accounts: Account[],
  transactions: Transaction[],
  currency: string
) {
  const matchingAccounts = accounts.filter((account) => account.currency === currency);
  const accountIds = new Set(matchingAccounts.map((account) => account.id));

  return {
    accounts: matchingAccounts,
    transactions: transactions.filter((transaction) => accountIds.has(transaction.accountId))
  };
}

export function getTransactionsForMonth(transactions: Transaction[], monthDate = new Date()) {
  const interval = {
    start: startOfMonth(monthDate),
    end: endOfMonth(monthDate)
  };

  return transactions.filter((transaction) =>
    isWithinInterval(parseISO(transaction.date), interval)
  );
}

export function calculateMonthlySummary(transactions: Transaction[], monthDate = new Date()) {
  const monthTransactions = getTransactionsForMonth(transactions, monthDate);
  const monthlyIncome = monthTransactions
    .filter((transaction) => transaction.type === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0);
  const monthlyExpenses = monthTransactions
    .filter((transaction) => transaction.type === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0);
  const savingsRate =
    monthlyIncome === 0 ? 0 : ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100;

  return {
    monthlyIncome,
    monthlyExpenses,
    savingsRate
  };
}

export function calculateSpendingByCategory(
  transactions: Transaction[],
  categories: Category[],
  monthDate = new Date()
) {
  const expenses = getTransactionsForMonth(transactions, monthDate).filter(
    (transaction) => transaction.type === 'expense'
  );

  return categories
    .map((category) => {
      const value = expenses
        .filter((transaction) => transaction.categoryId === category.id)
        .reduce((total, transaction) => total + transaction.amount, 0);

      return {
        name: category.name,
        value,
        color: category.color
      };
    })
    .filter((item) => item.value > 0);
}

export function calculateBudgetUsage(
  budget: Budget,
  transactions: Transaction[]
): BudgetUsage {
  const monthDate = parseISO(`${budget.month}-01`);
  const spent = getTransactionsForMonth(transactions, monthDate)
    .filter(
      (transaction) =>
        transaction.type === 'expense' && transaction.categoryId === budget.categoryId
    )
    .reduce((total, transaction) => total + transaction.amount, 0);

  return {
    budget,
    spent,
    remaining: budget.limit - spent,
    percentageUsed: budget.limit === 0 ? 0 : (spent / budget.limit) * 100
  };
}
