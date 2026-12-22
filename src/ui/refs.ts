import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { ModelState, type Account, type Category, type Currency } from '../domain/schema'
import { formatAmount } from '../domain/money'

export interface Refs {
  accounts: Account[]
  categories: Category[]
  accountById: Map<string, Account>
  categoryById: Map<string, Category>
  currencyByCode: Map<string, Currency>
  money: (amount: number, currencyCode: string) => string
}

export function useRefs(): Refs | undefined {
  const accounts = useLiveQuery(() => db.accounts.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const currencies = useLiveQuery(() => db.currencies.toArray(), [])
  if (!accounts || !categories || !currencies) return undefined
  const currencyByCode = new Map(currencies.map((c) => [c.code, c]))
  return {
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
