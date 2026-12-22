import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { PinansyusDB } from './db'
import { importBackup } from './service'
import { recentIds, saveTransaction, setDeleted, suggestNotes } from './transactions'
import { computeBalances } from '../domain/balances'
import { TransactionType } from '../domain/schema'

const fixture = readFileSync('fixtures/synthetic-v9.json', 'utf8')
let db: PinansyusDB

beforeEach(async () => {
  db = new PinansyusDB(`tx-${Math.random()}`)
  await importBackup(db, fixture)
})

const balance = async (id: string) => computeBalances(await db.transactions.toArray()).get(id)

describe('saveTransaction', () => {
  it('adds an expense that lowers the balance', async () => {
    const before = (await balance('acc-cash'))!
    const tx = await saveTransaction(db, {
      type: TransactionType.Expense,
      amount: 5000,
      date: Date.now(),
      accountFromId: 'acc-cash',
      categoryId: 'cat-food',
      note: ' snack ',
    })
    expect(tx.note).toBe('snack')
    expect(tx.account_to_id).toBeNull()
    expect(await balance('acc-cash')).toBe(before - 5000)
  })

  it('rejects a missing date', async () => {
    await expect(
      saveTransaction(db, { type: TransactionType.Expense, amount: 100, date: NaN, accountFromId: 'acc-cash' }),
    ).rejects.toThrow('Enter a date.')
  })

  it('edits in place, keeping unknown fields and the id', async () => {
    await db.transactions.update('t2', { future_field: 'x' } as never)
    await saveTransaction(db, {
      id: 't2',
      type: TransactionType.Expense,
      amount: 30000,
      date: 1700000100000,
      accountFromId: 'acc-cash',
      categoryId: 'cat-food',
      note: 'lunch',
    })
    const t = (await db.transactions.get('t2')) as Record<string, unknown>
    expect(t.amount).toBe(30000)
    expect(t.future_field).toBe('x')
    expect(await db.transactions.count()).toBe(5)
  })

  it('converts type changes: income clears account_from', async () => {
    await saveTransaction(db, {
      id: 't2',
      type: TransactionType.Income,
      amount: 25050,
      date: 1700000100000,
      accountToId: 'acc-cash',
    })
    const t = await db.transactions.get('t2')
    expect(t?.account_from_id).toBeNull()
    expect(t?.account_to_id).toBe('acc-cash')
  })

  it('rejects invalid input', async () => {
    const base = { date: 1, amount: 100 }
    await expect(saveTransaction(db, { ...base, type: 1 })).rejects.toThrow('account')
    await expect(saveTransaction(db, { ...base, amount: 0, type: 1, accountFromId: 'a' })).rejects.toThrow('amount')
    await expect(
      saveTransaction(db, { ...base, type: 3, accountFromId: 'a', accountToId: 'a' }),
    ).rejects.toThrow('differ')
  })
})

describe('delete and suggestions', () => {
  it('soft-deletes and restores, changing the balance', async () => {
    const before = (await balance('acc-cash'))!
    await setDeleted(db, 't2', true)
    expect((await db.transactions.get('t2'))?.model_state).toBe(2)
    expect(await balance('acc-cash')).toBe(before + 25050)
    await setDeleted(db, 't2', false)
    expect(await balance('acc-cash')).toBe(before)
  })

  it('suggests notes by frequency and prefix, ignoring deleted rows', async () => {
    const all = await db.transactions.toArray()
    expect(suggestNotes(all, 'l')).toEqual(['lunch'])
    expect(suggestNotes(all, 'del')).toEqual([])
    expect(recentIds(all, (t) => t.account_from_id)[0]).toBe('acc-cash')
  })
})
