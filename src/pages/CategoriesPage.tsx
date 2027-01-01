import { Edit2, Plus, Trash2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { db } from '../db';
import { useDbQuery } from '../hooks/useDbQuery';
import {
  categoryAllowsType,
  categorySchema,
  type CategoryFormValues
} from '../lib/validation';
import type { Category } from '../types';

const emptyForm: CategoryFormValues = {
  name: '',
  kind: 'expense',
  color: '#6a8f75'
};

export function CategoriesPage() {
  const { data: categories } = useDbQuery(() => db.categories.orderBy('name').toArray(), []);
  const { data: transactions } = useDbQuery(() => db.transactions.toArray(), []);
  const [form, setForm] = useState<CategoryFormValues>(emptyForm);
  const [editing, setEditing] = useState<Category | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: budgets } = useDbQuery(() => db.budgets.toArray(), []);
  const usedCategoryIds = new Set(
    [...transactions, ...budgets].map((item) => item.categoryId)
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
    setErrors({});
  };

  async function submit() {
    const parsed = categorySchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }

    const conflictsWithTransactions =
      editing &&
      editing.kind !== parsed.data.kind &&
      transactions.some(
        (transaction) =>
          transaction.categoryId === editing.id &&
          !categoryAllowsType(parsed.data.kind, transaction.type)
      );
    if (conflictsWithTransactions) {
      setErrors({ kind: "Existing transactions in this category don't match that kind" });
      return;
    }

    const timestamp = new Date().toISOString();
    if (editing) {
      await db.categories.update(editing.id, { ...parsed.data, updatedAt: timestamp });
    } else {
      await db.categories.add({
        id: crypto.randomUUID(),
        isDefault: false,
        createdAt: timestamp,
        updatedAt: timestamp,
        ...parsed.data
      });
    }
    resetForm();
  }

  async function remove(category: Category) {
    if (usedCategoryIds.has(category.id)) {
      alert(
        'This category is used by transactions or budgets. Reassign or delete those before deleting it.'
      );
      return;
    }
    await db.categories.delete(category.id);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Default categories are included, and custom categories stay local."
      />

      <section className="grid gap-6 xl:grid-cols-[390px_1fr]">
        <div className="panel p-5">
          <h2 className="text-base font-semibold text-slate-950">
            {editing ? 'Edit category' : 'New category'}
          </h2>
          <div className="mt-4 space-y-4">
            <Field label="Name" error={errors.name}>
              <input
                className="field"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Groceries"
              />
            </Field>
            <Field label="Kind" error={errors.kind}>
              <select
                className="field"
                value={form.kind}
                onChange={(event) =>
                  setForm({ ...form, kind: event.target.value as CategoryFormValues['kind'] })
                }
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="both">Both</option>
              </select>
            </Field>
            <Field label="Color" error={errors.color}>
              <div className="flex gap-2">
                <input
                  className="h-10 w-14 rounded-md border border-slate-300 p-1"
                  type="color"
                  value={form.color}
                  onChange={(event) => setForm({ ...form, color: event.target.value })}
                />
                <input
                  className="field"
                  value={form.color}
                  onChange={(event) => setForm({ ...form, color: event.target.value })}
                />
              </div>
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
          {categories.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Kind</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td className="table-cell">
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-950">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          {category.name}
                        </span>
                      </td>
                      <td className="table-cell capitalize">{category.kind}</td>
                      <td className="table-cell">{category.isDefault ? 'Default' : 'Custom'}</td>
                      <td className="table-cell">
                        {usedCategoryIds.has(category.id) ? 'In use' : 'Unused'}
                      </td>
                      <td className="table-cell">
                        <div className="flex justify-end gap-2">
                          <button
                            className="btn btn-secondary"
                            type="button"
                            title="Edit category"
                            onClick={() => {
                              setEditing(category);
                              setForm({
                                name: category.name,
                                kind: category.kind,
                                color: category.color
                              });
                            }}
                          >
                            <Edit2 size={16} aria-hidden="true" />
                          </button>
                          <button
                            className="btn btn-danger"
                            type="button"
                            title={
                              usedCategoryIds.has(category.id)
                                ? 'Used by transactions or budgets'
                                : 'Delete category'
                            }
                            disabled={usedCategoryIds.has(category.id)}
                            onClick={() => void remove(category)}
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
              <EmptyState title="No categories" message="Default categories are added on first run." />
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
