import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { exportBackup, importBackup } from '../db/service'
import { mergeSeedDefaults } from '../db/seed'
import seedJson from '../assets/seed.json?raw'
import type { ImportReport } from '../domain/backup'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export const notify = (text: string) => window.dispatchEvent(new CustomEvent('pinansyus:toast', { detail: text }))

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')

export async function exportNow() {
  const name = `Pinansyus ${stamp()}.json`
  download(name, await exportBackup(db))
  notify(`Exported ${name}.`)
  return name
}

export function ExportBanner() {
  const count = useLiveQuery(() => db.transactions.count(), [])
  const last = useLiveQuery(() => db.meta.get('lastExportedAt'), [])
  if (!count) return null
  const days = typeof last?.value === 'number' ? Math.floor((Date.now() - last.value) / 86_400_000) : null
  if (days !== null && days < 7) return null
  return (
    <p className="banner">
      {days === null ? 'You have never exported a backup.' : `Last export ${days} days ago.`}{' '}
      <button onClick={() => void exportNow()}>Export now</button>
    </p>
  )
}

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`

const FRIENDLY = 'That file is not a Financius v9 backup, so nothing was changed.'

export function Backup() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)
  const [importing, setImporting] = useState(false)
  const [report, setReport] = useState<ImportReport | null>(null)
  const counts = useLiveQuery(async () => ({
    transactions: await db.transactions.count(),
    accounts: await db.accounts.count(),
  }), [])
  const last = useLiveQuery(() => db.meta.get('lastExportedAt'), [])
  const lastAt = typeof last?.value === 'number' ? new Date(last.value).toLocaleString() : null
  const hasData = !!counts && counts.transactions + counts.accounts > 0

  async function onExport() {
    try {
      const name = await exportNow()
      setMessage({ text: `Saved ${name} to your Downloads.`, ok: true })
    } catch {
      setMessage({ text: 'Export failed. Nothing was saved.', ok: false })
    }
  }

  async function onImport(file: File) {
    if (
      hasData &&
      !confirm('Replace ALL current data with this file? A snapshot of the current data will be downloaded first.')
    ) {
      return
    }
    setImporting(true)
    setMessage(null)
    try {
      const { report, snapshot } = await importBackup(db, await file.text())
      await mergeSeedDefaults(db, seedJson)
      if (snapshot) download(`pinansyus-snapshot-${stamp()}.json`, snapshot)
      setReport(report)
      setMessage({ text: 'Import complete.', ok: true })
      notify('Import complete.')
      await navigator.storage?.persist?.()
    } catch {
      setMessage({ text: FRIENDLY, ok: false })
    } finally {
      setImporting(false)
    }
  }

  return (
    <>
      <section className="status">
        <p><strong>Stored only on this phone.</strong> Nothing is uploaded.</p>
        <p className="muted">
          {counts ? `${plural(counts.transactions, 'transaction')}, ${plural(counts.accounts, 'account')}.` : ''}{' '}
          {lastAt ? `Last exported ${lastAt}.` : 'Never exported.'}
        </p>
      </section>
      <div className="stack">
        <button className="primary" onClick={() => void onExport()} disabled={!hasData || importing}>
          Export backup
        </button>
        <button onClick={() => fileRef.current?.click()} disabled={importing} aria-busy={importing}>{importing ? 'Importing…' : 'Import backup'}</button>
        {importing && <div className="progress" role="progressbar" aria-label="Importing backup"><span /></div>}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void onImport(f)
          }}
        />
      </div>
      {message && <p className={message.ok ? 'muted' : 'error'} role="status">{message.text}</p>}
      {report && (report.droppedCurrencies.length > 0 || report.droppedTags > 0) && (
        <details>
          <summary>What was changed during import</summary>
          <p>
            Duplicate currencies merged:{' '}
            {report.droppedCurrencies.map((c) => c.code).join(', ') || 'none'}
          </p>
          <p>Tags skipped (not supported yet): {report.droppedTags}</p>
        </details>
      )}
    </>
  )
}