import { Edit2, Plus, Trash2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { accountTypes } from '../constants';
import { db } from '../db';
import { useDbQuery } from '../hooks/useDbQuery';
import { calculateAccountBalance } from '../lib/calculations';
import { formatCurrency, titleCase } from '../lib/format';
import { accountSchema, type AccountFormValues } from '../lib/validation';
import type { Account } from '../types';

const emptyForm: AccountFormValues = {
  name: '',
  type: 'bank',
  openingBalance: 0,
  currency: 'USD'
};

export function AccountsPage() {
  const { data: accounts } = useDbQuery(() => db.accounts.orderBy('name').toArray(), []);
  const { data: transactions } = useDbQuery(() => db.transactions.toArray(), []);
  const [form, setForm] = useState<AccountFormValues>(emptyForm);
  const [editing, setEditing] = useState<Account | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
    setErrors({});
  };

  async function submit() {
    const parsed = accountSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }

    const timestamp = new Date().toISOString();
    if (editing) {
      await db.accounts.update(editing.id, { ...parsed.data, updatedAt: timestamp });
    } else {
      await db.accounts.add({
        id: crypto.randomUUID(),
        createdAt: timestamp,
        updatedAt: timestamp,
        ...parsed.data
      });
    }
    resetForm();
  }

  async function remove(account: Account) {
    const hasTransactions = transactions.some((transaction) => transaction.accountId === account.id);
    if (hasTransactions) {
      alert('Delete or move transactions for this account before deleting it.');
      return;
    }
    await db.accounts.delete(account.id);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        description="Create and maintain local cash, bank, card, wallet, and other accounts."
      />

      <section className="grid gap-6 xl:grid-cols-[390px_1fr]">
        <div className="panel p-5">
          <h2 className="text-base font-semibold text-slate-950">
            {editing ? 'Edit account' : 'New account'}
          </h2>
          <div className="mt-4 space-y-4">
            <Field label="Name" error={errors.name}>
              <input
                className="field"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Main Bank"
              />
            </Field>
            <Field label="Type" error={errors.type}>
              <select
                className="field"
                value={form.type}
                onChange={(event) =>
                  setForm({ ...form, type: event.target.value as AccountFormValues['type'] })
                }
              >
                {accountTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Opening balance" error={errors.openingBalance}>
              <input
                className="field"
                type="number"
                step="0.01"
                value={form.openingBalance}
                onChange={(event) => setForm({ ...form, openingBalance: Number(event.target.value) })}
              />
            </Field>
            <Field label="Currency" error={errors.currency}>
              <input
                className="field uppercase"
                value={form.currency}
                maxLength={3}
                onChange={(event) =>
                  setForm({ ...form, currency: event.target.value.toUpperCase() })
                }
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
          {accounts.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Opening</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <tr key={account.id}>
                      <td className="table-cell font-semibold text-slate-950">{account.name}</td>
                      <td className="table-cell">{titleCase(account.type)}</td>
                      <td className="table-cell text-right">
                        {formatCurrency(account.openingBalance, account.currency)}
                      </td>
                      <td className="table-cell text-right font-semibold">
                        {formatCurrency(calculateAccountBalance(account, transactions), account.currency)}
                      </td>
                      <td className="table-cell">
                        <div className="flex justify-end gap-2">
                          <button
                            className="btn btn-secondary"
                            type="button"
                            title="Edit account"
                            onClick={() => {
                              setEditing(account);
                              setForm({
                                name: account.name,
                                type: account.type,
                                openingBalance: account.openingBalance,
                                currency: account.currency
                              });
                            }}
                          >
                            <Edit2 size={16} aria-hidden="true" />
                          </button>
                          <button
                            className="btn btn-danger"
                            type="button"
                            title="Delete account"
                            onClick={() => void remove(account)}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No accounts yet" message="Create an account to start tracking balances." />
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
