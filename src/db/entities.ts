import type { PinansyusDB } from './db'
import { ModelState, TransactionType, type Account, type Category, type Tag } from '../domain/schema'

export interface AccountInput {
  id?: string
  title: string
  currencyCode: string
  note: string
  includeInTotals: boolean
  /** Leave undefined to keep the saved value. */
  isDebt?: boolean
}

export async function saveAccount(db: PinansyusDB, i: AccountInput): Promise<Account> {
  const title = i.title.trim()
  if (!title) throw new Error('Enter a name.')
  const existing = i.id ? await db.accounts.get(i.id) : undefined
  if (i.id && !existing) throw new Error('Account not found.')
  if (!existing && !(await db.currencies.where('code').equals(i.currencyCode).first())) {
    throw new Error('Pick a currency.')
  }
  const account: Account = {
    ...existing,
    id: existing?.id ?? crypto.randomUUID(),
    model_state: ModelState.Active,
    sync_state: 1,
    updated_at: Date.now(),
    // Currency is fixed once created: changing it would silently re-denominate history.
    currency_code: existing?.currency_code ?? i.currencyCode,
    title,
    note: i.note.trim(),
    balance: existing?.balance ?? 0,
    include_in_totals: i.includeInTotals,
    ...(i.isDebt !== undefined && { is_debt: i.isDebt }),
  }
  await db.accounts.put(account)
  return account
}

export interface CategoryInput {
  id?: string
  title: string
  type: number
  color: number
}

export async function saveCategory(db: PinansyusDB, i: CategoryInput): Promise<Category> {
  const title = i.title.trim()
  if (!title) throw new Error('Enter a name.')
  if (i.type !== TransactionType.Expense && i.type !== TransactionType.Income) {
    throw new Error('Categories are for expenses or income.')
  }
  const existing = i.id ? await db.categories.get(i.id) : undefined
  if (i.id && !existing) throw new Error('Category not found.')
  const sortOrder = existing
    ? existing.sort_order
    : 1 + Math.max(-1, ...(await db.categories.where('transaction_type').equals(i.type).toArray()).map((c) => c.sort_order))
  const category: Category = {
    ...existing,
    id: existing?.id ?? crypto.randomUUID(),
    model_state: ModelState.Active,
    sync_state: 1,
    updated_at: Date.now(),
    title,
    color: i.color,
    transaction_type: existing?.transaction_type ?? i.type,
    sort_order: sortOrder,
  }
  await db.categories.put(category)
  return category
}

export interface TagInput {
  id?: string
  title: string
}

// Names are unique ignoring case: adding one that exists returns it (restoring it if deleted).
export async function saveTag(db: PinansyusDB, i: TagInput): Promise<Tag> {
  const title = i.title.trim()
  if (!title) throw new Error('Enter a name.')
  const existing = i.id ? await db.tags.get(i.id) : undefined
  if (i.id && !existing) throw new Error('Tag not found.')
  const same = (await db.tags.toArray())
    .filter((t) => t.id !== existing?.id && t.title.toLowerCase() === title.toLowerCase())
    .sort((a, b) => a.model_state - b.model_state)[0]
  if (same?.model_state === ModelState.Active) {
    if (existing) throw new Error('That tag already exists.')
    return same
  }
  const reuse = existing ?? same
  const tag: Tag = {
    ...reuse,
    id: reuse?.id ?? crypto.randomUUID(),
    model_state: ModelState.Active,
    sync_state: 1,
    updated_at: Date.now(),
    title,
  }
  await db.tags.put(tag)
  return tag
}

export async function setEntityDeleted(
  db: PinansyusDB,
  table: 'accounts' | 'categories' | 'tags',
  id: string,
  deleted: boolean,
): Promise<void> {
  await db[table].update(id, {
    model_state: deleted ? ModelState.Deleted : ModelState.Active,
    sync_state: 1,
    updated_at: Date.now(),
  })
}
