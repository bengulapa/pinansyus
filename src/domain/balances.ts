import { ModelState, TransactionState, TransactionType, type Transaction } from './schema'

// Balance = sum of active, confirmed transactions.
export function computeBalances(transactions: Transaction[]): Map<string, number> {
  const balances = new Map<string, number>()
  const add = (id: string | null | undefined, delta: number) => {
    if (id) balances.set(id, (balances.get(id) ?? 0) + delta)
  }
  for (const t of transactions) {
    if (t.model_state !== ModelState.Active) continue
    if (t.transaction_state !== TransactionState.Confirmed) continue
    switch (t.transaction_type) {
      case TransactionType.Expense:
        add(t.account_from_id, -t.amount)
        break
      case TransactionType.Income:
        add(t.account_to_id, t.amount)
        break
      case TransactionType.Transfer:
        add(t.account_from_id, -t.amount)
        add(t.account_to_id, Math.round(t.amount * t.exchange_rate))
        break
    }
  }
  return balances
}
