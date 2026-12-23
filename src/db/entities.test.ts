import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { PinansyusDB } from './db'
import { saveAccount, saveCategory, saveTag, setEntityDeleted } from './entities'
import { importBackup } from './service'
import { TransactionType } from '../domain/schema'

let db: PinansyusDB

beforeEach(async () => {
  db = new PinansyusDB(`ent-${Math.random()}`)
  await importBackup(db, readFileSync('fixtures/synthetic-v9.json', 'utf8'))
})

describe('saveAccount', () => {
  it('creates an account and keeps currency fixed on edit', async () => {
    const a = await saveAccount(db, { title: ' Bank ', currencyCode: 'PHP', note: '', includeInTotals: true })
    expect(a.title).toBe('Bank')
    const other = (await db.currencies.toArray()).find((c) => c.code !== 'PHP')!
    const edited = await saveAccount(db, { id: a.id, title: 'Bank 2', currencyCode: other.code, note: 'n', includeInTotals: false })
    expect(edited.currency_code).toBe('PHP')
    expect(edited.include_in_totals).toBe(false)
  })

  it('rejects blank names and unknown currencies', async () => {
    await expect(saveAccount(db, { title: ' ', currencyCode: 'PHP', note: '', includeInTotals: true })).rejects.toThrow()
    await expect(saveAccount(db, { title: 'x', currencyCode: 'ZZZ', note: '', includeInTotals: true })).rejects.toThrow()
  })
})

describe('saveTag', () => {
  it('keeps names unique ignoring case and restores a deleted one', async () => {
    const a = await saveTag(db, { title: ' Japan ' })
    expect(a.title).toBe('Japan')
    expect((await saveTag(db, { title: 'japan' })).id).toBe(a.id)
    const b = await saveTag(db, { title: 'Work' })
    await expect(saveTag(db, { id: b.id, title: 'JAPAN' })).rejects.toThrow()
    await setEntityDeleted(db, 'tags', a.id, true)
    const again = await saveTag(db, { title: 'Japan' })
    expect(again).toMatchObject({ id: a.id, model_state: 1 })
  })
})

describe('saveCategory', () => {
  it('appends sort order and supports soft delete', async () => {
    const a = await saveCategory(db, { title: 'Fun', type: TransactionType.Expense, color: 1 })
    const b = await saveCategory(db, { title: 'Fun 2', type: TransactionType.Expense, color: 1 })
    expect(b.sort_order).toBe(a.sort_order + 1)
    await setEntityDeleted(db, 'categories', a.id, true)
    expect((await db.categories.get(a.id))!.model_state).toBe(2)
  })

  it('rejects transfer type', async () => {
    await expect(saveCategory(db, { title: 'x', type: TransactionType.Transfer, color: 0 })).rejects.toThrow()
  })
})
