import type { Account } from './schema'

// The saved flag wins; without one, "Credit" or "CC" in the name marks a debt account.
export const isDebtAccount = (a: Pick<Account, 'title' | 'is_debt'>) => a.is_debt ?? /\b(credit|cc)\b/i.test(a.title)

export const isDebt = (a: Account, balance: number) => balance < 0 || isDebtAccount(a)

export interface NetWorth {
  currency: string
  assets: number
  /** Amount owed, positive. Goes below zero only if debt accounts are overpaid. */
  debts: number
  net: number
}

// One row per currency, since amounts in different currencies can't be added.
export function netWorth(accounts: Account[], balances: Map<string, number>): NetWorth[] {
  const out = new Map<string, NetWorth>()
  for (const a of accounts) {
    if (!a.include_in_totals) continue
    let row = out.get(a.currency_code)
    if (!row) out.set(a.currency_code, (row = { currency: a.currency_code, assets: 0, debts: 0, net: 0 }))
    const balance = balances.get(a.id) ?? 0
    if (isDebt(a, balance)) row.debts -= balance
    else row.assets += balance
    row.net += balance
  }
  return [...out.values()].sort((a, b) => a.currency.localeCompare(b.currency))
}
