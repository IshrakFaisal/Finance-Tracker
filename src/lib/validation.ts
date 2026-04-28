import { z } from 'zod';

const requiredString = z.string().trim().min(1, 'Required');
const positiveNumber = z.coerce.number().positive('Amount must be positive');

export const accountSchema = z.object({
  name: requiredString,
  type: z.enum(['cash', 'bank', 'credit-card', 'mobile-wallet', 'other']),
  openingBalance: z.coerce.number(),
  currency: z.string().trim().min(3, 'Use a 3-letter currency code').max(3)
});

export const categorySchema = z.object({
  name: requiredString,
  kind: z.enum(['income', 'expense', 'both']),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Use a hex color')
});

export const transactionSchema = z.object({
  accountId: requiredString,
  type: z.enum(['income', 'expense']),
  amount: positiveNumber,
  categoryId: requiredString,
  date: requiredString,
  note: z.string().trim().max(240).optional().default('')
});

export const budgetSchema = z.object({
  categoryId: requiredString,
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM'),
  limit: positiveNumber
});

export const settingsSchema = z.object({
  defaultCurrency: z.string().trim().min(3, 'Use a 3-letter currency code').max(3)
});

export const idSchema = z.string().min(1);

export const storedAccountSchema = accountSchema.extend({
  id: idSchema,
  createdAt: requiredString,
  updatedAt: requiredString
});

export const storedCategorySchema = categorySchema.extend({
  id: idSchema,
  isDefault: z.boolean(),
  createdAt: requiredString,
  updatedAt: requiredString
});

export const storedTransactionSchema = z.object({
  id: idSchema,
  accountId: requiredString,
  type: z.enum(['income', 'expense', 'transfer']),
  amount: positiveNumber,
  categoryId: requiredString,
  date: requiredString,
  note: z.string(),
  createdAt: requiredString,
  updatedAt: requiredString
});

export const storedBudgetSchema = budgetSchema.extend({
  id: idSchema,
  createdAt: requiredString,
  updatedAt: requiredString
});

export const appSettingsSchema = z.object({
  id: z.literal('app'),
  defaultCurrency: z.string().trim().min(3).max(3),
  firstRunCompleted: z.boolean()
});

export const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: requiredString,
  data: z.object({
    accounts: z.array(storedAccountSchema),
    transactions: z.array(storedTransactionSchema),
    categories: z.array(storedCategorySchema),
    budgets: z.array(storedBudgetSchema),
    settings: z.array(appSettingsSchema)
  })
});

export type AccountFormValues = z.infer<typeof accountSchema>;
export type CategoryFormValues = z.infer<typeof categorySchema>;
export type TransactionFormValues = z.infer<typeof transactionSchema>;
export type BudgetFormValues = z.infer<typeof budgetSchema>;
