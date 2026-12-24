import type { PinansyusDB } from './db'
import {
  ModelState,
  TransactionState,
  TransactionType,
  type Transaction,
} from '../domain/schema'

export interface TransactionInput {
  id?: string
  type: number
  amount: number
  date: number
  accountFromId?: string | null
  accountToId?: string | null
  categoryId?: string | null
  tagIds?: string[]
  note?: string
  pending?: boolean
  includeInReports?: boolean
  exchangeRate?: number
}

export function validateInput(i: TransactionInput): string | null {
  if (!Number.isInteger(i.amount) || i.amount <= 0) return 'Enter an amount greater than zero.'
  if (!Number.isFinite(i.date)) return 'Enter a date.'
  if (i.type === TransactionType.Expense && !i.accountFromId) return 'Choose an account.'
  if (i.type === TransactionType.Income && !i.accountToId) return 'Choose an account.'
  if (i.type === TransactionType.Transfer) {
    if (!i.accountFromId || !i.accountToId) return 'Choose both accounts.'
    if (i.accountFromId === i.accountToId) return 'Accounts must differ.'
  }
  return null
}

// Saves a new transaction or edits an existing one, preserving fields we don't edit (including unknown ones).
export async function saveTransaction(db: PinansyusDB, i: TransactionInput): Promise<Transaction> {
  const error = validateInput(i)
  if (error) throw new Error(error)
  const existing = i.id ? await db.transactions.get(i.id) : undefined
  const isTransfer = i.type === TransactionType.Transfer
  const tx: Transaction = {
    sync_state: 1,
    tag_ids: [],
    ...existing,
    id: existing?.id ?? crypto.randomUUID(),
    model_state: ModelState.Active,
    updated_at: Date.now(),
    transaction_type: i.type,
    amount: i.amount,
    date: i.date,
    account_from_id: i.type === TransactionType.Income ? null : i.accountFromId,
    account_to_id: i.type === TransactionType.Expense ? null : i.accountToId,
    category_id: isTransfer ? null : (i.categoryId ?? null),
    ...(i.tagIds && { tag_ids: i.tagIds }),
    note: i.note?.trim() ?? '',
    transaction_state: i.pending ? TransactionState.Pending : TransactionState.Confirmed,
    include_in_reports: i.includeInReports ?? true,
    exchange_rate: isTransfer ? (i.exchangeRate ?? existing?.exchange_rate ?? 1) : 1,
  }
  await db.transactions.put(tx)
  return tx
}

export async function setDeleted(db: PinansyusDB, id: string, deleted: boolean): Promise<void> {
  await db.transactions.update(id, {
    model_state: deleted ? ModelState.Deleted : ModelState.Active,
    updated_at: Date.now(),
  })
}

// Most frequent notes first, optionally filtered by prefix.
export function suggestNotes(transactions: Transaction[], prefix: string, limit = 6): string[] {
  const p = prefix.trim().toLowerCase()
  const counts = new Map<string, number>()
  for (const t of transactions) {
    const n = t.note?.trim()
    if (!n || t.model_state !== ModelState.Active) continue
    if (p && !n.toLowerCase().startsWith(p)) continue
    counts.set(n, (counts.get(n) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([n]) => n)
}

// Ids ordered by most recent use, for recent-first pickers.
export function recentIds(
  transactions: Transaction[],
  pick: (t: Transaction) => string | null | undefined,
): string[] {
  const latest = new Map<string, number>()
  for (const t of transactions) {
    const id = pick(t)
    if (id && t.model_state === ModelState.Active && t.date > (latest.get(id) ?? -1)) {
      latest.set(id, t.date)
    }
  }
  return [...latest.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id)
}
