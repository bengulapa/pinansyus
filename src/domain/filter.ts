import { parseAmount } from './money'
import { TransactionType, type Transaction } from './schema'

export interface TxFilter {
  text: string
  type: number | null
  accountId: string
  categoryId: string
  tagId: string
  min: string
  max: string
}

export const NO_FILTER: TxFilter = { text: '', type: null, accountId: '', categoryId: '', tagId: '', min: '', max: '' }
export const UNCATEGORIZED = 'none'

export const filterCount = (f: TxFilter) =>
  [f.type !== null, !!f.accountId, !!f.categoryId, !!f.tagId, parseAmount(f.min) !== null || parseAmount(f.max) !== null].filter(Boolean).length

export const isFiltering = (f: TxFilter) => f.text.trim() !== '' || filterCount(f) > 0

// Every set condition must hold. Each search word may match the note, category, a tag or an account name.
export function matcher(
  f: TxFilter,
  titles: {
    category: (id: string) => string | undefined
    account: (id: string) => string | undefined
    tag: (id: string) => string | undefined
  },
): (t: Transaction) => boolean {
  const words = f.text.toLowerCase().split(/\s+/).filter(Boolean)
  const min = parseAmount(f.min)
  const max = parseAmount(f.max)
  return (t) => {
    if (f.type !== null && t.transaction_type !== f.type) return false
    if (f.accountId && t.account_from_id !== f.accountId && t.account_to_id !== f.accountId) return false
    if (f.categoryId === UNCATEGORIZED) {
      if (t.category_id || t.transaction_type === TransactionType.Transfer) return false
    } else if (f.categoryId && t.category_id !== f.categoryId) return false
    if (f.tagId && !t.tag_ids?.includes(f.tagId)) return false
    if (min !== null && t.amount < min) return false
    if (max !== null && t.amount > max) return false
    if (words.length === 0) return true
    const haystack = [
      t.note,
      t.category_id ? titles.category(t.category_id) : '',
      t.account_from_id ? titles.account(t.account_from_id) : '',
      t.account_to_id ? titles.account(t.account_to_id) : '',
      ...(t.tag_ids ?? []).map(titles.tag),
    ].join('\n').toLowerCase()
    return words.every((w) => haystack.includes(w))
  }
}
