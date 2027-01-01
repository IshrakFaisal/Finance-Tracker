import { format } from 'date-fns';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { db } from '../db';
import { useDbQuery } from '../hooks/useDbQuery';
import {
  calculateBudgetUsage,
  filterByCurrency,
  getPrimaryCurrency,
  listCurrencies
} from '../lib/calculations';
import { formatCurrency, formatPercent } from '../lib/format';
import { budgetSchema, type BudgetFormValues } from '../lib/validation';
import type { Budget } from '../types';

const currentMonth = format(new Date(), 'yyyy-MM');
const emptyForm: BudgetFormValues = {
  categoryId: '',
  month: currentMonth,
  limit: 0
};

export function BudgetsPage() {
  const { data: budgets } = useDbQuery(() => db.budgets.orderBy('month').reverse().toArray(), []);
  const { data: categories } = useDbQuery(() => db.categories.orderBy('name').toArray(), []);
  const { data: transactions } = useDbQuery(() => db.transactions.toArray(), []);
  const { data: accounts } = useDbQuery(() => db.accounts.toArray(), []);
  const [form, setForm] = useState<BudgetFormValues>(emptyForm);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { data: settings } = useDbQuery(() => db.settings.toArray(), []);
  const currency = getPrimaryCurrency(accounts, settings[0]?.defaultCurrency);
  const hasOtherCurrencies = listCurrencies(accounts).length > 1;
  const budgetTransactions = filterByCurrency(accounts, transactions, currency).transactions;
  const categoryMap = new Map(categories.map((category) => [category.id, category]));
  const expenseCategories = categories.filter(
    (category) => category.kind === 'expense' || category.kind === 'both'
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
    setErrors({});
  };

  async function submit() {
    const parsed = budgetSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }

    const timestamp = new Date().toISOString();
    const existing = budgets.find(
      (budget) =>
        budget.categoryId === parsed.data.categoryId &&
        budget.month === parsed.data.month &&
        budget.id !== editing?.id
    );

    if (existing) {
      setErrors({ categoryId: 'A budget already exists for this category and month' });
      return;
    }

    if (editing) {
      await db.budgets.update(editing.id, { ...parsed.data, updatedAt: timestamp });
    } else {
      await db.budgets.add({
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
        title="Budgets"
        description="Track monthly category limits, remaining amounts, and usage warnings."
      />

      <section className="grid gap-6 xl:grid-cols-[390px_1fr]">
        <div className="panel p-5">
          <h2 className="text-base font-semibold text-slate-950">
            {editing ? 'Edit budget' : 'New monthly budget'}
          </h2>
          {hasOtherCurrencies ? (
            <p className="mt-1 text-xs text-slate-500">
              Budgets are in {currency} and only count spending from {currency} accounts.
            </p>
          ) : null}
          <div className="mt-4 space-y-4">
            <Field label="Category" error={errors.categoryId}>
              <select
                className="field"
                value={form.categoryId}
                onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
              >
                <option value="">Select category</option>
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Month" error={errors.month}>
              <input
                className="field"
                type="month"
                value={form.month}
                onChange={(event) => setForm({ ...form, month: event.target.value })}
              />
            </Field>
            <Field label="Limit" error={errors.limit}>
              <input
                className="field"
                type="number"
                step="0.01"
                value={form.limit}
                onChange={(event) => setForm({ ...form, limit: Number(event.target.value) })}
              />
            </Field>
            <div className="flex gap-2">
              <button className="btn btn-primary" type="button" onClick={submit}>
                <Plus size={16} aria-hidden="true" />
                {editing ? 'Save' : 'Create'}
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

        <div className="panel overflow-hidden">
          {budgets.length ? (
            <div className="divide-y divide-slate-100">
              {budgets.map((budget) => {
                const usage = calculateBudgetUsage(budget, budgetTransactions);
                const category = categoryMap.get(budget.categoryId);
                const statusClass =
                  usage.percentageUsed >= 100
                    ? 'bg-coral'
                    : usage.percentageUsed >= 80
                      ? 'bg-gold'
                      : 'bg-sage';

                return (
                  <div key={budget.id} className="p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: category?.color ?? '#7b8492' }}
                          />
                          <h3 className="font-semibold text-slate-950">
                            {category?.name ?? 'Unknown category'}
                          </h3>
                          <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                            {budget.month}
                          </span>
                        </div>
                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full ${statusClass}`}
                            style={{ width: `${Math.min(usage.percentageUsed, 100)}%` }}
                          />
                        </div>
                        <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-4">
                          <span>Limit {formatCurrency(budget.limit, currency)}</span>
                          <span>Spent {formatCurrency(usage.spent, currency)}</span>
                          <span>Remaining {formatCurrency(usage.remaining, currency)}</span>
                          <span>Used {formatPercent(usage.percentageUsed)}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          className="btn btn-secondary"
                          type="button"
                          title="Edit budget"
                          onClick={() => {
                            setEditing(budget);
                            setForm({
                              categoryId: budget.categoryId,
                              month: budget.month,
                              limit: budget.limit
                            });
                          }}
                        >
                          <Edit2 size={16} aria-hidden="true" />
                        </button>
                        <button
                          className="btn btn-danger"
                          type="button"
                          title="Delete budget"
                          onClick={() => void db.budgets.delete(budget.id)}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                title="No budgets"
                message="Create a monthly budget to compare planned and actual spending."
              />
            </div>
          )}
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
