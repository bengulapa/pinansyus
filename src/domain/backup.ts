import { backupSchema, ModelState, type Backup, type Currency } from './schema'

export interface ImportReport {
  droppedCurrencies: { code: string; symbol: string }[]
  droppedTags: number
}

const PREFERRED_SYMBOL: Record<string, string> = { JPY: '¥' }

// Accounts reference currencies by code, so collapsing duplicates by code needs no remapping.
export function parseBackup(json: string): { backup: Backup; report: ImportReport } {
  const backup = backupSchema.parse(JSON.parse(json))
  const byCode = new Map<string, Currency[]>()
  for (const c of backup.currencies) {
    byCode.set(c.code, [...(byCode.get(c.code) ?? []), c])
  }
  const kept: Currency[] = []
  const dropped: ImportReport['droppedCurrencies'] = []
  for (const [code, group] of byCode) {
    const keep = group.find((c) => c.symbol === PREFERRED_SYMBOL[code]) ?? group[0]
    kept.push(keep)
    for (const c of group) {
      if (c !== keep) dropped.push({ code, symbol: c.symbol })
    }
  }
  return {
    backup: { ...backup, currencies: kept, tags: [] },
    report: { droppedCurrencies: dropped, droppedTags: backup.tags.length },
  }
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify({ ...backup, timestamp: Date.now() }, null, 2)
}

// Currency of the accounts touched by the most active transactions; falls back to account count.
export function mostUsedCurrency(backup: Pick<Backup, 'accounts' | 'transactions'>): string | null {
  const currencyOf = new Map(backup.accounts.map((a) => [a.id, a.currency_code]))
  const counts = new Map<string, number>()
  const bump = (code: string | undefined) => code && counts.set(code, (counts.get(code) ?? 0) + 1)
  for (const t of backup.transactions) {
    if (t.model_state !== ModelState.Active) continue
    bump(currencyOf.get((t.account_from_id ?? t.account_to_id) ?? ''))
  }
  if (counts.size === 0) {
    for (const a of backup.accounts) if (a.model_state === ModelState.Active) bump(a.currency_code)
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null
}