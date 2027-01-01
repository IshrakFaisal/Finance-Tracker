import { isValid, parseISO } from 'date-fns';
import { z } from 'zod';
import type { CategoryKind, TransactionType } from '../types';

const requiredString = z.string().trim().min(1, 'Required');
const positiveNumber = z.coerce.number().positive('Amount must be positive');
const currencyCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code');

export function categoryAllowsType(kind: CategoryKind, type: TransactionType) {
  return kind === 'both' || kind === type;
}

export const accountSchema = z.object({
  name: requiredString,
  type: z.enum(['cash', 'bank', 'credit-card', 'mobile-wallet', 'other']),
  openingBalance: z.coerce.number(),
  currency: currencyCode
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
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM'),
  limit: positiveNumber
});

export const settingsSchema = z.object({
  defaultCurrency: currencyCode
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
  date: requiredString.refine((date) => isValid(parseISO(date)), 'Date must be valid'),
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
  defaultCurrency: currencyCode,
  firstRunCompleted: z.boolean()
});

export const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: requiredString,
  data: z
    .object({
      accounts: z.array(storedAccountSchema),
      transactions: z.array(storedTransactionSchema),
      categories: z.array(storedCategorySchema),
      budgets: z.array(storedBudgetSchema),
      settings: z.array(appSettingsSchema)
    })
    .superRefine((data, context) => {
      const accountIds = new Set(data.accounts.map((account) => account.id));
      const categoryIds = new Set(data.categories.map((category) => category.id));
      const missingAccount = data.transactions.filter((item) => !accountIds.has(item.accountId));
      const missingCategory = data.transactions.filter((item) => !categoryIds.has(item.categoryId));

      if (missingAccount.length) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['transactions'],
          message: `${missingAccount.length} with an account that isn't in the backup`
        });
      }
      if (missingCategory.length) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['transactions'],
          message: `${missingCategory.length} with a category that isn't in the backup`
        });
      }
    })
});

export type AccountFormValues = z.infer<typeof accountSchema>;
export type CategoryFormValues = z.infer<typeof categorySchema>;
export type TransactionFormValues = z.infer<typeof transactionSchema>;
export type BudgetFormValues = z.infer<typeof budgetSchema>;
