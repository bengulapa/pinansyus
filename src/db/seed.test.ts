import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PinansyusDB } from './db'
import { seedIfEmpty } from './seed'
import { importBackup } from './service'

const seed = readFileSync('src/assets/seed.json', 'utf8')

describe('seedIfEmpty', () => {
  it('adds currencies and categories (no accounts) once', async () => {
    const db = new PinansyusDB(`seed-${Math.random()}`)
    expect(await seedIfEmpty(db, seed)).toBe(true)
    expect(await db.currencies.where('code').equals('PHP').count()).toBe(1)
    expect(await db.categories.count()).toBe(8)
    expect(await db.accounts.count()).toBe(0)
    expect(await seedIfEmpty(db, seed)).toBe(false)
    expect(await db.categories.count()).toBe(8)
  })

  it('does not seed over existing data', async () => {
    const db = new PinansyusDB(`seed-${Math.random()}`)
    await importBackup(db, readFileSync('fixtures/synthetic-v9.json', 'utf8'))
    const before = await db.categories.count()
    expect(await seedIfEmpty(db, seed)).toBe(false)
    expect(await db.categories.count()).toBe(before)
  })
})
