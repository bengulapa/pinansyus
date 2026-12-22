import { ModelState, TransactionState, TransactionType, type Account, type Transaction } from './schema'

export interface CurrencySummary {
  currency: string
  expense: number
  income: number
  // category id (null = uncategorised) -> total, expenses only
  expenseByCategory: Map<string | null, number>
}

// Transfers are excluded; only active, confirmed, in-reports transactions count.
// Each amount is attributed to the currency of the account it moved in/out of.
export function summarize(transactions: Transaction[], accountById: Map<string, Account>): CurrencySummary[] {
  const out = new Map<string, CurrencySummary>()
  const get = (currency: string) => {
    let s = out.get(currency)
    if (!s) out.set(currency, (s = { currency, expense: 0, income: 0, expenseByCategory: new Map() }))
    return s
  }
  for (const t of transactions) {
    if (t.model_state !== ModelState.Active || t.transaction_state !== TransactionState.Confirmed || !t.include_in_reports) continue
    if (t.transaction_type === TransactionType.Expense) {
      const acc = t.account_from_id ? accountById.get(t.account_from_id) : undefined
      if (!acc) continue
      const s = get(acc.currency_code)
      s.expense += t.amount
      const key = t.category_id ?? null
      s.expenseByCategory.set(key, (s.expenseByCategory.get(key) ?? 0) + t.amount)
    } else if (t.transaction_type === TransactionType.Income) {
      const acc = t.account_to_id ? accountById.get(t.account_to_id) : undefined
      if (acc) get(acc.currency_code).income += t.amount
    }
  }
  return [...out.values()].sort((a, b) => b.expense + b.income - (a.expense + a.income))
}
