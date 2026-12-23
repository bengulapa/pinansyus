import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseBackup, serializeBackup } from './backup'
import { computeBalances } from './balances'
import { formatAmount, parseAmount } from './money'

const fixture = readFileSync('fixtures/synthetic-v9.json', 'utf8')

describe('import/export', () => {
  it('collapses duplicate currencies by code, preferring ¥ for JPY, and reports drops', () => {
    const { backup, report } = parseBackup(fixture)
    expect(backup.currencies.map((c) => [c.code, c.symbol]).sort()).toEqual([
      ['JPY', '¥'],
      ['PHP', '₱'],
    ])
    expect(report.droppedCurrencies).toHaveLength(2)
  })

  it('keeps soft-deleted rows, ids and unknown fields on round trip', () => {
    const { backup } = parseBackup(fixture)
    const out = JSON.parse(serializeBackup(backup))
    expect(out.transactions).toHaveLength(5)
    expect(out.transactions.find((t: { id: string }) => t.id === 't5').model_state).toBe(2)
    expect(out.accounts[0].future_field).toBe('kept')
    expect(out.categories).toHaveLength(3)
    expect(out.tags).toEqual(JSON.parse(fixture).tags)
  })

  it('rejects other versions', () => {
    expect(() => parseBackup(JSON.stringify({ version: 8 }))).toThrow()
  })
})

describe('balances', () => {
  it('uses active confirmed transactions only, with transfer rate', () => {
    const { backup } = parseBackup(fixture)
    const b = computeBalances(backup.transactions)
    expect(b.get('acc-cash')).toBe(100000 - 25050 - 10000)
    expect(b.get('acc-yen')).toBe(10000)
  })
})

describe('money', () => {
  it('always divides by 100; decimal_count only affects display', () => {
    const jpy = { symbol: '¥', symbol_position: 0, decimal_separator: '.', group_separator: ',', decimal_count: 0 }
    const php = { ...jpy, symbol: '₱', decimal_count: 2 }
    expect(formatAmount(6724900, jpy)).toBe('¥67,249')
    expect(formatAmount(-25050, php)).toBe('-₱250.50')
    expect(parseAmount('500')).toBe(50000)
    expect(parseAmount('12.34')).toBe(1234)
    expect(parseAmount('')).toBeNull()
  })
})
