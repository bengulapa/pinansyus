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
