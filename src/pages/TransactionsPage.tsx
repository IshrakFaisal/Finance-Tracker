import { format } from 'date-fns';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { db } from '../db';
import { useDbQuery } from '../hooks/useDbQuery';
import { formatCurrency } from '../lib/format';
import {
  categoryAllowsType,
  transactionSchema,
  type TransactionFormValues
} from '../lib/validation';
import type { Transaction, TransactionType } from '../types';

const emptyForm: TransactionFormValues = {
  accountId: '',
  type: 'expense',
  amount: 0,
  categoryId: '',
  date: format(new Date(), 'yyyy-MM-dd'),
  note: ''
};

export function TransactionsPage() {
  const { data: accounts } = useDbQuery(() => db.accounts.orderBy('name').toArray(), []);
  const { data: categories } = useDbQuery(() => db.categories.orderBy('name').toArray(), []);
  const { data: transactions } = useDbQuery(
    () => db.transactions.orderBy('date').reverse().toArray(),
    []
  );
  const [form, setForm] = useState<TransactionFormValues>(emptyForm);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState({
    query: '',
    startDate: '',
    endDate: '',
    categoryId: '',
    accountId: '',
    type: ''
  });

  const accountNames = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.name])),
    [accounts]
  );
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  );
  const currency = accounts.find((account) => account.id === form.accountId)?.currency ?? 'USD';

  const filteredTransactions = useMemo(
    () =>
      transactions.filter((transaction) => {
        const query = filters.query.toLowerCase();
        const categoryName = categoryNames.get(transaction.categoryId)?.toLowerCase() ?? '';
        const accountName = accountNames.get(transaction.accountId)?.toLowerCase() ?? '';
        const matchesQuery =
          !query ||
          transaction.note.toLowerCase().includes(query) ||
          categoryName.includes(query) ||
          accountName.includes(query);
        const matchesStart = !filters.startDate || transaction.date >= filters.startDate;
        const matchesEnd = !filters.endDate || transaction.date <= filters.endDate;
        const matchesCategory =
          !filters.categoryId || transaction.categoryId === filters.categoryId;
        const matchesAccount = !filters.accountId || transaction.accountId === filters.accountId;
        const matchesType = !filters.type || transaction.type === filters.type;

        return (
          matchesQuery &&
          matchesStart &&
          matchesEnd &&
          matchesCategory &&
          matchesAccount &&
          matchesType
        );
      }),
    [accountNames, categoryNames, filters, transactions]
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
    setErrors({});
  };

  function changeType(type: TransactionFormValues['type']) {
    const category = categories.find((item) => item.id === form.categoryId);
    const keepsCategory = category && categoryAllowsType(category.kind, type);
    setForm({ ...form, type, categoryId: keepsCategory ? category.id : '' });
  }

  async function submit() {
    const parsed = transactionSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }

    const category = categories.find((item) => item.id === parsed.data.categoryId);
    if (!category || !categoryAllowsType(category.kind, parsed.data.type)) {
      setErrors({ categoryId: `Choose a category for ${parsed.data.type}` });
      return;
    }

    const timestamp = new Date().toISOString();
    if (editing) {
      await db.transactions.update(editing.id, { ...parsed.data, updatedAt: timestamp });
    } else {
      await db.transactions.add({
        id: crypto.randomUUID(),
        createdAt: timestamp,
        updatedAt: timestamp,
        ...parsed.data
      });
    }
    resetForm();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description="Add, edit, delete, search, and filter local transactions."
      />

      <section className="grid gap-6 xl:grid-cols-[390px_1fr]">
        <div className="panel p-5">
          <h2 className="text-base font-semibold text-slate-950">
            {editing ? 'Edit transaction' : 'New transaction'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Transfer transactions need destination-account support and are disabled for this MVP.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Account" error={errors.accountId}>
              <select
                className="field"
                value={form.accountId}
                onChange={(event) => setForm({ ...form, accountId: event.target.value })}
              >
                <option value="">Select account</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Type" error={errors.type}>
              <select
                className="field"
                value={form.type}
                onChange={(event) =>
                  changeType(event.target.value as TransactionFormValues['type'])
                }
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="transfer" disabled>
                  Transfer
                </option>
              </select>
            </Field>
            <Field label="Amount" error={errors.amount}>
              <input
                className="field"
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })}
              />
            </Field>
            <Field label="Category" error={errors.categoryId}>
              <select
                className="field"
                value={form.categoryId}
                onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
              >
                <option value="">Select category</option>
                {categories
                  .filter((category) => categoryAllowsType(category.kind, form.type))
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Date" error={errors.date}>
              <input
                className="field"
                type="date"
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
              />
            </Field>
            <Field label="Note" error={errors.note}>
              <textarea
                className="field min-h-20 resize-y"
                value={form.note}
                onChange={(event) => setForm({ ...form, note: event.target.value })}
                placeholder="Optional note"
              />
            </Field>
            <div className="flex gap-2">
              <button className="btn btn-primary" type="button" onClick={submit}>
                <Plus size={16} aria-hidden="true" />
                {editing ? 'Save' : 'Add'}
              </button>
              {editing ? (
                <button className="btn btn-secondary" type="button" onClick={resetForm}>
                  <X size={16} aria-hidden="true" />
                  Cancel
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="panel p-4">
            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
              <label className="relative md:col-span-3 xl:col-span-2">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={16}
                  aria-hidden="true"
                />
                <input
                  className="field pl-9"
                  value={filters.query}
                  onChange={(event) => setFilters({ ...filters, query: event.target.value })}
                  placeholder="Search"
                />
              </label>
              <input
                className="field"
                type="date"
                value={filters.startDate}
                onChange={(event) => setFilters({ ...filters, startDate: event.target.value })}
              />
              <input
                className="field"
                type="date"
                value={filters.endDate}
                onChange={(event) => setFilters({ ...filters, endDate: event.target.value })}
              />
              <select
                className="field"
                value={filters.categoryId}
                onChange={(event) => setFilters({ ...filters, categoryId: event.target.value })}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <select
                className="field"
                value={filters.accountId}
                onChange={(event) => setFilters({ ...filters, accountId: event.target.value })}
              >
                <option value="">All accounts</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
              <select
                className="field"
                value={filters.type}
                onChange={(event) => setFilters({ ...filters, type: event.target.value })}
              >
                <option value="">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
          </div>

          <div className="panel overflow-hidden">
            {filteredTransactions.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px]">
                  <thead className="table-head">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Account</th>
                      <th className="px-4 py-3">Note</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((transaction) => {
                      const accountCurrency =
                        accounts.find((account) => account.id === transaction.accountId)?.currency ??
                        currency;
                      return (
                        <tr key={transaction.id}>
                          <td className="table-cell">{transaction.date}</td>
                          <td className="table-cell capitalize">{transaction.type}</td>
                          <td className="table-cell">
                            {categoryNames.get(transaction.categoryId) ?? 'Unknown'}
                          </td>
                          <td className="table-cell">
                            {accountNames.get(transaction.accountId) ?? 'Unknown'}
                          </td>
                          <td className="table-cell max-w-64 truncate">{transaction.note}</td>
                          <td className="table-cell text-right font-semibold">
                            {formatCurrency(transaction.amount, accountCurrency)}
                          </td>
                          <td className="table-cell">
                            <div className="flex justify-end gap-2">
                              <button
                                className="btn btn-secondary"
                                type="button"
                                title="Edit transaction"
                                onClick={() => {
                                  setEditing(transaction);
                                  setForm({
                                    accountId: transaction.accountId,
                                    type: transaction.type as Exclude<TransactionType, 'transfer'>,
                                    amount: transaction.amount,
                                    categoryId: transaction.categoryId,
                                    date: transaction.date,
                                    note: transaction.note
                                  });
                                }}
                                disabled={transaction.type === 'transfer'}
                              >
                                <Edit2 size={16} aria-hidden="true" />
                              </button>
                              <button
                                className="btn btn-danger"
                                type="button"
                                title="Delete transaction"
                                onClick={() => void db.transactions.delete(transaction.id)}
                              >
                                <Trash2 size={16} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-5">
                <EmptyState
                  title="No matching transactions"
                  message="Add a transaction or adjust the filters to see local records."
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Field({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="label">{label}</span>
      {children}
      {error ? <span className="text-xs text-coral">{error}</span> : null}
    </label>
  );
}
