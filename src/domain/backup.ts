import { backupSchema, type Backup, type Currency } from './schema'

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
