import { mostUsedCurrency, parseBackup, serializeBackup, type ImportReport } from '../domain/backup'
import { backupSchema, type Backup } from '../domain/schema'
import type { PinansyusDB } from './db'

// meta key holding the imported file's unknown top-level fields.
const EXTRA_KEY = 'backupExtra'

export async function snapshotJson(db: PinansyusDB): Promise<string> {
  const [currencies, categories, tags, accounts, transactions] = await Promise.all([
    db.currencies.toArray(),
    db.categories.toArray(),
    db.tags.toArray(),
    db.accounts.toArray(),
    db.transactions.toArray(),
  ])
  const extra = (await db.meta.get(EXTRA_KEY))?.value as Record<string, unknown> | undefined
  const backup: Backup = { ...extra, version: 9, currencies, categories, tags, accounts, transactions }
  return serializeBackup(backup)
}

export async function markExported(db: PinansyusDB): Promise<void> {
  await db.meta.put({ key: 'lastExportedAt', value: Date.now() })
}

export interface MergeReport {
  added: number
  updated: number
}

type Row = { id: string; updated_at?: number }

// Records are matched by id. The most recently edited copy wins; ties keep the local one.
function planMerge<T extends Row>(local: T[], incoming: T[]): { put: T[]; added: number } {
  const byId = new Map(local.map((r) => [r.id, r]))
  const put: T[] = []
  let added = 0
  for (const r of incoming) {
    const mine = byId.get(r.id)
    if (!mine) {
      put.push(r)
      added++
    } else if ((r.updated_at ?? 0) > (mine.updated_at ?? 0)) {
      put.push(r)
    }
  }
  return { put, added }
}

// Non-destructive import for syncing devices: adds records this device lacks and takes the newer
// copy of records both have. Nothing is removed, because deletes travel as soft-deleted records.
export async function mergeBackup(db: PinansyusDB, json: string): Promise<MergeReport> {
  const { backup } = parseBackup(json)
  return db.transaction(
    'rw',
    [db.currencies, db.categories, db.tags, db.accounts, db.transactions],
    async () => {
      // Accounts refer to currencies by code, so a code already present here is never added twice.
      const localCurrencies = await db.currencies.toArray()
      const idByCode = new Map(localCurrencies.map((c) => [c.code, c.id]))
      const incomingCurrencies = backup.currencies.filter((c) => (idByCode.get(c.code) ?? c.id) === c.id)
      const plans = [
        [db.currencies, planMerge(localCurrencies, incomingCurrencies)],
        [db.categories, planMerge(await db.categories.toArray(), backup.categories)],
        [db.tags, planMerge(await db.tags.toArray(), backup.tags)],
        [db.accounts, planMerge(await db.accounts.toArray(), backup.accounts)],
        [db.transactions, planMerge(await db.transactions.toArray(), backup.transactions)],
      ] as const
      let added = 0
      let updated = 0
      for (const [table, plan] of plans) {
        await (table as { bulkPut(rows: unknown[]): Promise<unknown> }).bulkPut(plan.put)
        added += plan.added
        updated += plan.put.length - plan.added
      }
      return { added, updated }
    },
  )
}

// Replace-all import. Snapshot is the pre-import export, returned so the caller can offer it for download.
export async function importBackup(
  db: PinansyusDB,
  json: string,
): Promise<{ report: ImportReport; snapshot: string | null }> {
  const { backup, report } = parseBackup(json)
  const hadData = (await db.transactions.count()) + (await db.accounts.count()) > 0
  const snapshot = hadData ? await snapshotJson(db) : null
  await db.transaction(
    'rw',
    [db.currencies, db.categories, db.tags, db.accounts, db.transactions, db.meta],
    async () => {
      await Promise.all([
        db.currencies.clear(),
        db.categories.clear(),
        db.tags.clear(),
        db.accounts.clear(),
        db.transactions.clear(),
      ])
      await db.currencies.bulkAdd(backup.currencies)
      await db.categories.bulkAdd(backup.categories)
      await db.tags.bulkAdd(backup.tags)
      await db.accounts.bulkAdd(backup.accounts)
      await db.transactions.bulkAdd(backup.transactions)
      await db.meta.delete('lastExportedAt')
      const extra = Object.entries(backup).filter(([key]) => !(key in backupSchema.shape))
      await db.meta.put({ key: EXTRA_KEY, value: Object.fromEntries(extra) })
      const used = mostUsedCurrency(backup)
      if (used) await db.meta.put({ key: 'defaultCurrency', value: used })
    },
  )
  return { report, snapshot }
}
