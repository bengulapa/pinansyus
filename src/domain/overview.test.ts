import { describe, expect, it } from 'vitest'
import { periodRange, shiftPeriod, periodLabel } from './period'
import { expenseTrend, summarize } from './summary'
import type { Account, Transaction } from './schema'

describe('period', () => {
  it('month range is half-open and shifts across years', () => {
    const p = { unit: 'month' as const, anchor: new Date(2026, 11, 22).getTime() }
    expect(periodRange(p)).toEqual([new Date(2026, 11, 1).getTime(), new Date(2027, 0, 1).getTime()])
    expect(periodLabel(shiftPeriod(p, 1))).toContain('2027')
  })
  it('week starts on Monday', () => {
    const [s] = periodRange({ unit: 'week', anchor: new Date(2026, 11, 20).getTime() }) // Sunday
    expect(new Date(s).getDay()).toBe(1)
    expect(new Date(s).getDate()).toBe(14)
  })
})

describe('summarize', () => {
  const acc = (id: string, cur: string) => ({ id, currency_code: cur }) as Account
  const accounts = new Map([['a', acc('a', 'PHP')], ['b', acc('b', 'USD')]])
  const tx = (o: Partial<Transaction>) =>
    ({ model_state: 1, transaction_state: 1, include_in_reports: true, amount: 100, transaction_type: 1, account_from_id: 'a', category_id: 'c', ...o }) as Transaction
  it('groups by currency, skips transfers, pending, deleted and hidden', () => {
    const r = summarize(
      [
        tx({}),
        tx({ amount: 300, transaction_type: 2, account_from_id: null, account_to_id: 'a' }),
        tx({ transaction_type: 3, account_to_id: 'b' }),
        tx({ transaction_state: 2 }),
        tx({ model_state: 2 }),
        tx({ include_in_reports: false }),
        tx({ amount: 50, account_from_id: 'b', category_id: null }),
      ],
      accounts,
    )
    const php = r.find((s) => s.currency === 'PHP')!
    expect([php.expense, php.income]).toEqual([100, 300])
    expect(r.find((s) => s.currency === 'USD')!.expenseByCategory.get(null)).toBe(50)
  })
})

describe('expenseTrend', () => {
  it('buckets daily across the whole period, including empty days', () => {
    const accounts = new Map([['a', { id: 'a', currency_code: 'PHP' } as Account]])
    const day = (d: number) => new Date(2026, 11, d, 12).getTime()
    const t = (date: number, amount: number) =>
      ({ model_state: 1, transaction_state: 1, include_in_reports: true, transaction_type: 1, account_from_id: 'a', date, amount }) as Transaction
    const pts = expenseTrend([t(day(1), 100), t(day(1), 50), t(day(31), 25)], accounts, 'PHP', new Date(2026, 11, 1).getTime(), new Date(2027, 0, 1).getTime(), false)
    expect(pts).toHaveLength(31)
    expect([pts[0].value, pts[1].value, pts[30].value]).toEqual([150, 0, 25])
  })
})