import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { PinansyusDB } from './db'
import { saveTransaction, setDeleted } from './transactions'
import { importBackup, mergeBackup, snapshotJson } from './service'
import { TransactionType } from '../domain/schema'

const fixture = readFileSync('fixtures/synthetic-v9.json', 'utf8')
let a: PinansyusDB
let b: PinansyusDB

beforeEach(async () => {
  a = new PinansyusDB(`merge-a-${Math.random()}`)
  b = new PinansyusDB(`merge-b-${Math.random()}`)
  await importBackup(a, fixture)
  await importBackup(b, fixture)
})

describe('mergeBackup', () => {
  it('adds transactions made on the other device', async () => {
    const tx = await saveTransaction(b, {
      type: TransactionType.Expense,
      amount: 1234,
      date: Date.now(),
      accountFromId: 'acc-cash',
      note: 'from phone b',
    })
    const report = await mergeBackup(a, await snapshotJson(b))
    expect(report).toEqual({ added: 1, updated: 0 })
    expect((await a.transactions.get(tx.id))?.note).toBe('from phone b')
  })

  it('takes the newer copy and carries deletes across', async () => {
    const [first, second] = await a.transactions.toArray()
    await a.transactions.update(first.id, { note: 'old', updated_at: 100 })
    await b.transactions.update(first.id, { note: 'new', updated_at: 200 })
    await setDeleted(b, second.id, true)
    await mergeBackup(a, await snapshotJson(b))
    expect((await a.transactions.get(first.id))?.note).toBe('new')
    expect((await a.transactions.get(second.id))?.model_state).toBe(2)
  })

  it('keeps the local copy when it is newer or the same age, and is repeatable', async () => {
    const [first] = await a.transactions.toArray()
    await a.transactions.update(first.id, { note: 'mine', updated_at: 300 })
    await b.transactions.update(first.id, { note: 'theirs', updated_at: 200 })
    const json = await snapshotJson(b)
    expect(await mergeBackup(a, json)).toEqual({ added: 0, updated: 0 })
    expect(await mergeBackup(a, json)).toEqual({ added: 0, updated: 0 })
    expect((await a.transactions.get(first.id))?.note).toBe('mine')
  })

  it('does not add a second currency with the same code', async () => {
    const data = JSON.parse(await snapshotJson(b))
    data.currencies.push({ ...data.currencies[0], id: 'other-id' })
    await mergeBackup(a, JSON.stringify(data))
    expect(await a.currencies.count()).toBe(2)
  })
})
