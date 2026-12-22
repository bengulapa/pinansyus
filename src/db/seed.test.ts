import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PinansyusDB } from './db'
import { mergeSeedDefaults, seedOnFirstRun } from './seed'
import { importBackup } from './service'

const seed = readFileSync('src/assets/seed.json', 'utf8')

describe('seed defaults', () => {
  it('fills an empty database with all stock currencies and categories, keeping colours', async () => {
    const db = new PinansyusDB(`seed-${Math.random()}`)
    await seedOnFirstRun(db, seed)
    expect(await db.currencies.count()).toBe(9)
    expect(await db.categories.count()).toBe(8)
    expect(await db.accounts.count()).toBe(4)
    expect((await db.meta.get('defaultCurrency'))?.value).toBe('USD')
    expect((await db.categories.toArray()).every((c) => c.color !== 0)).toBe(true)
    await seedOnFirstRun(db, seed)
    expect(await db.categories.count()).toBe(8)
  })

  it('adds only what an imported backup is missing and never resurrects deleted ones', async () => {
    const db = new PinansyusDB(`seed-${Math.random()}`)
    await importBackup(db, readFileSync('fixtures/synthetic-v9.json', 'utf8'))
    const first = await db.categories.toArray().then((c) => c[0])
    await db.categories.update(first.id, { model_state: 2 })
    const before = await db.categories.count()
    await mergeSeedDefaults(db, seed)
    const after = await db.categories.toArray()
    expect(after.filter((c) => c.title === first.title && c.transaction_type === first.transaction_type)).toHaveLength(1)
    expect(after.length).toBeGreaterThanOrEqual(before)
    expect(await mergeSeedDefaults(db, seed)).toEqual({ currencies: 0, categories: 0 })
  })
})
