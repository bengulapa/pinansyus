import 'fake-indexeddb/auto'
import { existsSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { PinansyusDB } from './db'
import { importBackup, snapshotJson } from './service'
import { computeBalances } from '../domain/balances'
import { mostUsedCurrency, parseBackup } from '../domain/backup'
import { summarize } from '../domain/summary'
import { ModelState, TransactionState, TransactionType } from '../domain/schema'

// Deterministic generator shaped like a real multi-year, multi-currency export:
// duplicate currency rows, soft-deleted and pending rows, cross-currency transfers, long names.
function generate(count = 3000) {
  let seed = 42
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
  const meta = { sync_state: 3 }
  const cur = (id: string, code: string, symbol: string, decimal_count = 2) => ({
    id, model_state: 1, ...meta, code, symbol, symbol_position: 0, decimal_separator: '.', group_separator: ',', decimal_count,
  })
  const currencies = [cur('c1', 'PHP', '₱'), cur('c2', 'PHP', 'PHP'), cur('c3', 'USD', '$'), cur('c4', 'JPY', '¥', 0), cur('c5', 'JPY', 'JP¥', 0)]
  const codes = ['PHP', 'PHP', 'PHP', 'PHP', 'USD', 'JPY']
  const accounts = codes.map((code, i) => ({
    id: `a${i}`, model_state: i === 5 ? 2 : 1, ...meta, currency_code: code,
    title: i === 1 ? 'x'.repeat(120) : `Account ${i}`, note: '', balance: 0, include_in_totals: true,
  }))
  const categories = Array.from({ length: 8 }, (_, i) => ({
    id: `k${i}`, model_state: 1, ...meta, title: `Cat ${i}`, color: 0xff000000 + i * 12345, transaction_type: i < 6 ? 1 : 2, sort_order: i,
  }))
  const transactions = Array.from({ length: count }, (_, i) => {
    const r = rnd()
    const type = r < 0.7 ? 1 : r < 0.85 ? 2 : 3
    const from = Math.floor(rnd() * 5)
    const to = type === 3 ? (from + 1 + Math.floor(rnd() * 4)) % 5 : from
    return {
      id: `t${i}`, model_state: rnd() < 0.03 ? 2 : 1, ...meta,
      account_from_id: type === 2 ? null : `a${from}`,
      account_to_id: type === 1 ? null : `a${to}`,
      category_id: type === 3 || rnd() < 0.1 ? null : `k${type === 1 ? Math.floor(rnd() * 6) : 6 + Math.floor(rnd() * 2)}`,
      tag_ids: [], date: 1.6e12 + Math.floor(rnd() * 8e10), amount: 1 + Math.floor(rnd() * 500000),
      exchange_rate: type === 3 && codes[from] !== codes[to] ? 0.5 : 1,
      note: rnd() < 0.3 ? '' : `note ${Math.floor(rnd() * 40)}`,
      transaction_state: rnd() < 0.05 ? 2 : 1, transaction_type: type, include_in_reports: type !== 3,
    }
  })
  return { version: 9, timestamp: 1.7e12, currencies, categories, tags: [], accounts, transactions }
}

// Optional: point PINANSYUS_REAL_EXPORT at a private export to run the same checks on real data.
const realPath = process.env.PINANSYUS_REAL_EXPORT
const sources: [string, string][] = [['synthetic', JSON.stringify(generate())]]
if (realPath && existsSync(realPath)) sources.push(['real export', readFileSync(realPath, 'utf8')])

describe.each(sources)('%s data', (_name, json) => {
  let db: PinansyusDB
  const backup = parseBackup(json).backup

  beforeAll(async () => {
    db = new PinansyusDB(`real-${Math.random()}`)
    await importBackup(db, json)
  })

  it('collapses duplicate currencies to one row per code', async () => {
    const codes = (await db.currencies.toArray()).map((c) => c.code)
    expect(new Set(codes).size).toBe(codes.length)
    expect(backup.accounts.every((a) => codes.includes(a.currency_code))).toBe(true)
  })

  it('keeps every row through import and export', async () => {
    const out = JSON.parse(await snapshotJson(db))
    expect(out.transactions).toHaveLength(backup.transactions.length)
    expect(out.accounts).toHaveLength(backup.accounts.length)
  })

  it('balances conserve money: same-currency transfers net to zero, totals match the rules', () => {
    const balances = computeBalances(backup.transactions)
    const sameCurrencyTotal = [...balances.values()].reduce((a, b) => a + b, 0)
    let expected = 0
    for (const t of backup.transactions) {
      if (t.model_state !== ModelState.Active || t.transaction_state !== TransactionState.Confirmed) continue
      if (t.transaction_type === TransactionType.Expense) expected -= t.amount
      else if (t.transaction_type === TransactionType.Income) expected += t.amount
      else expected += Math.round(t.amount * t.exchange_rate) - t.amount
    }
    expect(sameCurrencyTotal).toBe(expected)
  })

  it('summaries ignore transfers, pending and deleted rows and never go negative', () => {
    const accountById = new Map(backup.accounts.map((a) => [a.id, a]))
    const summaries = summarize(backup.transactions, accountById)
    for (const s of summaries) {
      const byCat = [...s.expenseByCategory.values()].reduce((a, b) => a + b, 0)
      expect(byCat).toBe(s.expense)
      expect(s.expense).toBeGreaterThanOrEqual(0)
      expect(s.income).toBeGreaterThanOrEqual(0)
    }
  })

  it('sets the default currency to the most used one', async () => {
    const saved = (await db.meta.get('defaultCurrency'))?.value
    expect(saved).toBe(mostUsedCurrency(backup))
    const counts = new Map<string, number>()
    const cur = new Map(backup.accounts.map((a) => [a.id, a.currency_code]))
    for (const t of backup.transactions) {
      if (t.model_state !== ModelState.Active) continue
      const code = cur.get((t.account_from_id ?? t.account_to_id) ?? '')
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1)
    }
    const top = Math.max(...counts.values())
    expect(counts.get(saved as string)).toBe(top)
  })

  it('importing twice gives the same result', async () => {
    const before = JSON.parse(await snapshotJson(db))
    await importBackup(db, json)
    const after = JSON.parse(await snapshotJson(db))
    expect(after.transactions).toEqual(before.transactions)
    expect(after.currencies).toEqual(before.currencies)
  })
})

describe('mostUsedCurrency', () => {
  it('falls back to active accounts when there are no transactions', () => {
    const b = generate(0)
    expect(mostUsedCurrency(parseBackup(JSON.stringify(b)).backup)).toBe('PHP')
  })
})
