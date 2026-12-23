import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { PinansyusDB } from './db'
import { importBackup, snapshotJson } from './service'

const fixture = readFileSync('fixtures/synthetic-v9.json', 'utf8')
let db: PinansyusDB

beforeEach(async () => {
  db = new PinansyusDB(`test-${Math.random()}`)
})

describe('db service', () => {
  it('imports then exports without losing rows or unknown fields', async () => {
    const { snapshot } = await importBackup(db, fixture)
    expect(snapshot).toBeNull()
    const out = JSON.parse(await snapshotJson(db))
    expect(out.transactions).toHaveLength(5)
    expect(out.currencies).toHaveLength(2)
    expect(out.accounts.find((a: { id: string }) => a.id === 'acc-cash').future_field).toBe('kept')
  })

  it('keeps unknown top-level fields until the next import replaces them', async () => {
    await importBackup(db, JSON.stringify({ ...JSON.parse(fixture), future_top: { a: 1 } }))
    expect(JSON.parse(await snapshotJson(db)).future_top).toEqual({ a: 1 })
    await importBackup(db, fixture)
    expect(JSON.parse(await snapshotJson(db))).not.toHaveProperty('future_top')
  })

  it('snapshots existing data before replacing', async () => {
    await importBackup(db, fixture)
    const { snapshot } = await importBackup(db, fixture)
    expect(JSON.parse(snapshot!).transactions).toHaveLength(5)
    expect(await db.transactions.count()).toBe(5)
  })

  it('leaves data untouched when the file is invalid', async () => {
    await importBackup(db, fixture)
    await expect(importBackup(db, '{"version":8}')).rejects.toThrow()
    expect(await db.transactions.count()).toBe(5)
  })
})
