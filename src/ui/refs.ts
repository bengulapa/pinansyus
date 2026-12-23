import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { ModelState, type Account, type Category, type Currency } from '../domain/schema'
import { formatAmount } from '../domain/money'
import { computeBalances } from '../domain/balances'

export interface Refs {
  accounts: Account[]
  categories: Category[]
  accountById: Map<string, Account>
  categoryById: Map<string, Category>
  currencyByCode: Map<string, Currency>
  defaultCurrency: string | undefined
  money: (amount: number, currencyCode: string) => string
}

// Summed once per database change, not on every render.
export const useBalances = () => useLiveQuery(async () => computeBalances(await db.transactions.toArray()), [])

/** By name, with accounts left out of totals last. */
export const sortAccounts = (accounts: Account[]) =>
  [...accounts].sort((a, b) => Number(b.include_in_totals) - Number(a.include_in_totals) || a.title.localeCompare(b.title))

export function useRefs(): Refs | undefined {
  const accounts = useLiveQuery(() => db.accounts.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const currencies = useLiveQuery(() => db.currencies.toArray(), [])
  const currencyByCode = new Map((currencies ?? []).map((c) => [c.code, c]))
  const meta = useLiveQuery(() => db.meta.get('defaultCurrency'), [])
  if (!accounts || !categories || !currencies) return undefined
  const saved = typeof meta?.value === 'string' && currencyByCode.has(meta.value) ? meta.value : undefined
  return {
    defaultCurrency: saved ?? (currencyByCode.has('PHP') ? 'PHP' : undefined),
    accounts: accounts.filter((a) => a.model_state === ModelState.Active),
    categories: categories.filter((c) => c.model_state === ModelState.Active),
    accountById: new Map(accounts.map((a) => [a.id, a])),
    categoryById: new Map(categories.map((c) => [c.id, c])),
    currencyByCode,
    money: (amount, code) => {
      const cur = currencyByCode.get(code)
      return cur ? formatAmount(amount, cur) : `${(amount / 100).toFixed(2)} ${code}`
    },
  }
}
