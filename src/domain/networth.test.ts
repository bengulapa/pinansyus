import { describe, expect, it } from 'vitest'
import { isDebtAccount, netWorth } from './networth'
import type { Account } from './schema'

const account = (id: string, over: Partial<Account> = {}) =>
  ({ id, title: id, currency_code: 'PHP', include_in_totals: true, ...over }) as Account

describe('debt accounts', () => {
  it('reads Credit or CC as whole words unless the flag says otherwise', () => {
    for (const title of ['Credit Card', 'BPI CC', 'cc-metrobank']) expect(isDebtAccount({ title })).toBe(true)
    for (const title of ['Accounts', 'Creditors fund', 'Savings']) expect(isDebtAccount({ title })).toBe(false)
    expect(isDebtAccount({ title: 'Credit Union', is_debt: false })).toBe(false)
    expect(isDebtAccount({ title: 'Car loan', is_debt: true })).toBe(true)
  })
})

describe('netWorth', () => {
  it('splits assets and debts per currency and skips accounts left out of totals', () => {
    const accounts = [
      account('cash'),
      account('overdrawn'),
      account('card', { title: 'CC' }),
      account('hidden', { include_in_totals: false }),
      account('usd', { currency_code: 'USD' }),
    ]
    const balances = new Map([['cash', 1000], ['overdrawn', -200], ['card', 50], ['hidden', 9999], ['usd', 5000]])
    expect(netWorth(accounts, balances)).toEqual([
      { currency: 'USD', assets: 5000, debts: 0, net: 5000 },
      { currency: 'PHP', assets: 1000, debts: 150, net: 850 },
    ])
  })
})
