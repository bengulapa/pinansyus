import { z } from 'zod'

export const ModelState = { Active: 1, Deleted: 2 } as const
export const TransactionState = { Confirmed: 1, Pending: 2 } as const
export const TransactionType = { Expense: 1, Income: 2, Transfer: 3 } as const

// passthrough() keeps fields we don't know about so export stays lossless.
const base = {
  id: z.string(),
  model_state: z.number(),
  sync_state: z.number().optional(),
  // Pinansyus only: epoch ms of the last edit, used to merge backups. Absent counts as oldest.
  updated_at: z.number().optional(),
}

export const currencySchema = z
  .object({
    ...base,
    code: z.string(),
    symbol: z.string(),
    symbol_position: z.number(),
    decimal_separator: z.string(),
    group_separator: z.string(),
    decimal_count: z.number(),
  })
  .passthrough()

export const accountSchema = z
  .object({
    ...base,
    currency_code: z.string(),
    title: z.string(),
    note: z.string().nullish(),
    balance: z.number(),
    include_in_totals: z.boolean(),
    // Pinansyus only; absent means "guess from the name".
    is_debt: z.boolean().optional(),
  })
  .passthrough()

export const categorySchema = z
  .object({
    ...base,
    title: z.string(),
    color: z.number(),
    transaction_type: z.number(),
    sort_order: z.number(),
  })
  .passthrough()

export const tagSchema = z.object({ ...base, title: z.string() }).passthrough()

export const transactionSchema = z
  .object({
    ...base,
    account_from_id: z.string().nullish(),
    account_to_id: z.string().nullish(),
    category_id: z.string().nullish(),
    tag_ids: z.array(z.string()).default([]),
    date: z.number(),
    amount: z.number(),
    exchange_rate: z.number(),
    note: z.string().nullish(),
    transaction_state: z.number(),
    transaction_type: z.number(),
    include_in_reports: z.boolean(),
  })
  .passthrough()

export const backupSchema = z
  .object({
    version: z.literal(9),
    timestamp: z.number().optional(),
    currencies: z.array(currencySchema),
    categories: z.array(categorySchema),
    tags: z.array(tagSchema).default([]),
    accounts: z.array(accountSchema),
    transactions: z.array(transactionSchema),
  })
  .passthrough()

export type Currency = z.infer<typeof currencySchema>
export type Account = z.infer<typeof accountSchema>
export type Category = z.infer<typeof categorySchema>
export type Tag = z.infer<typeof tagSchema>
export type Transaction = z.infer<typeof transactionSchema>
export type Backup = z.infer<typeof backupSchema>
