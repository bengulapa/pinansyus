import { parseBackup } from '../domain/backup'
import type { PinansyusDB } from './db'

const key = (title: string, type: number) => `${type}:${title.trim().toLowerCase()}`

// Adds Financius's stock currencies and categories that are missing, matching by currency code and
// category title and type. Existing and soft-deleted records are never touched, so deleted
// defaults stay deleted. Its sample accounts are USD placeholders and tags are unsupported, so both are skipped.
export async function mergeSeedDefaults(
  db: PinansyusDB,
  seedJson: string,
): Promise<{ currencies: number; categories: number }> {
  const { backup } = parseBackup(seedJson)
  return db.transaction('rw', [db.currencies, db.categories], async () => {
    const codes = new Set((await db.currencies.toArray()).map((c) => c.code))
    const existing = await db.categories.toArray()
    const titles = new Set(existing.map((c) => key(c.title, c.transaction_type)))
    const nextOrder = new Map<number, number>()
    for (const c of existing) nextOrder.set(c.transaction_type, Math.max(nextOrder.get(c.transaction_type) ?? 0, c.sort_order + 1))

    const newCurrencies = backup.currencies.filter((c) => !codes.has(c.code))
    const newCategories = backup.categories
      .filter((c) => !titles.has(key(c.title, c.transaction_type)))
      .map((c) => {
        const order = nextOrder.get(c.transaction_type) ?? 0
        nextOrder.set(c.transaction_type, order + 1)
        return { ...c, sort_order: existing.length ? order : c.sort_order }
      })
    await db.currencies.bulkAdd(newCurrencies)
    await db.categories.bulkAdd(newCategories)
    return { currencies: newCurrencies.length, categories: newCategories.length }
  })
}

// Fresh installs only: gives a new user the stock accounts so they don't start from a blank screen.
async function seedStarterAccounts(db: PinansyusDB, seedJson: string): Promise<void> {
  if ((await db.accounts.count()) > 0 || (await db.transactions.count()) > 0) return
  const accounts = parseBackup(seedJson).backup.accounts.filter((a) => a.model_state === 1)
  await db.accounts.bulkAdd(accounts)
  const code = accounts[0]?.currency_code
  if (code && !(await db.meta.get('defaultCurrency'))) await db.meta.put({ key: 'defaultCurrency', value: code })
}

// Runs once per install so existing data picks up the defaults too.
export async function seedOnFirstRun(db: PinansyusDB, seedJson: string): Promise<void> {
  if (await db.meta.get('seedMerged')) return
  await mergeSeedDefaults(db, seedJson)
  await seedStarterAccounts(db, seedJson)
  await db.meta.put({ key: 'seedMerged', value: true })
}
