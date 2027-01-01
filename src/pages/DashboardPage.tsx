import { format } from 'date-fns';
import { useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { db } from '../db';
import { useDbQuery } from '../hooks/useDbQuery';
import {
  calculateMonthlySummary,
  calculateSpendingByCategory,
  calculateTotalBalance,
  filterByCurrency,
  getPrimaryCurrency,
  listCurrencies
} from '../lib/calculations';
import { formatCurrency, formatPercent } from '../lib/format';

export function DashboardPage() {
  const { data: accounts } = useDbQuery(() => db.accounts.toArray(), []);
  const { data: transactions } = useDbQuery(
    () => db.transactions.orderBy('date').reverse().toArray(),
    []
  );
  const { data: categories } = useDbQuery(() => db.categories.toArray(), []);
  const { data: settings } = useDbQuery(() => db.settings.toArray(), []);
  const [selectedCurrency, setSelectedCurrency] = useState('');
  const currencies = listCurrencies(accounts);
  const currency = currencies.includes(selectedCurrency)
    ? selectedCurrency
    : getPrimaryCurrency(accounts, settings[0]?.defaultCurrency);
  const inCurrency = filterByCurrency(accounts, transactions, currency);
  const summary = calculateMonthlySummary(inCurrency.transactions);
  const spending = calculateSpendingByCategory(inCurrency.transactions, categories);
  const totalBalance = calculateTotalBalance(inCurrency.accounts, inCurrency.transactions);
  const recentTransactions = transactions.slice(0, 6);
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const accountsById = new Map(accounts.map((account) => [account.id, account]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Current month overview for ${format(new Date(), 'MMMM yyyy')}`}
        action={
          currencies.length > 1 ? (
            <label className="block space-y-1">
              <span className="label">Totals in</span>
              <select
                className="field"
                value={currency}
                onChange={(event) => setSelectedCurrency(event.target.value)}
              >
                {currencies.map((code) => (
                  <option key={code} value={code}>
                    {code} accounts
                  </option>
                ))}
              </select>
            </label>
          ) : null
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total balance" value={formatCurrency(totalBalance, currency)} />
        <MetricCard label="Monthly income" value={formatCurrency(summary.monthlyIncome, currency)} />
        <MetricCard
          label="Monthly expenses"
          value={formatCurrency(summary.monthlyExpenses, currency)}
        />
        <MetricCard label="Savings rate" value={formatPercent(summary.savingsRate)} />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1.3fr]">
        <div className="panel p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-950">Spending by category</h2>
            <p className="text-sm text-slate-500">Expense distribution for this month</p>
          </div>
          {spending.length ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spending}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={2}
                  >
                    {spending.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value), currency)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No spending yet"
              message="Add expense transactions to see your category chart."
            />
          )}
        </div>

        <div className="panel overflow-hidden">
          <div className="border-b border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-950">Recent transactions</h2>
            <p className="text-sm text-slate-500">Latest local activity</p>
          </div>
          {recentTransactions.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td className="table-cell">{transaction.date}</td>
                      <td className="table-cell capitalize">{transaction.type}</td>
                      <td className="table-cell">
                        {categoryNames.get(transaction.categoryId) ?? 'Unknown'}
                      </td>
                      <td className="table-cell">
                        {accountsById.get(transaction.accountId)?.name ?? 'Unknown'}
                      </td>
                      <td
                        className={[
                          'table-cell text-right font-semibold',
                          transaction.type === 'income' ? 'text-sage' : 'text-coral'
                        ].join(' ')}
                      >
                        {transaction.type === 'expense' ? '-' : '+'}
                        {formatCurrency(
                          transaction.amount,
                          accountsById.get(transaction.accountId)?.currency ?? currency
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                title="No transactions"
                message="Create an account and add your first transaction to populate the dashboard."
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-5">
      <p className="label">{label}</p>
      <p className="mt-3 break-words text-2xl font-bold text-slate-950">{value}</p>
    </div>
  );
}
