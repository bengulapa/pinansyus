import { parseBackup } from '../domain/backup'
import type { PinansyusDB } from './db'

// First-run defaults: Financius's stock currencies and categories. Its sample accounts are
// USD placeholders, so they are left out and the user creates their own.
export async function seedIfEmpty(db: PinansyusDB, seedJson: string): Promise<boolean> {
  if (await db.meta.get('seeded')) return false
  const empty = (await db.currencies.count()) + (await db.categories.count()) + (await db.accounts.count()) === 0
  await db.meta.put({ key: 'seeded', value: true })
  if (!empty) return false
  const { backup } = parseBackup(seedJson)
  await db.transaction('rw', [db.currencies, db.categories], async () => {
    await db.currencies.bulkAdd(backup.currencies)
    await db.categories.bulkAdd(backup.categories)
  })
  return true
}
