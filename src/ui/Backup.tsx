import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { importBackup, markExported, mergeBackup, snapshotJson } from '../db/service'
import { mergeSeedDefaults } from '../db/seed'
import seedJson from '../assets/seed.json?raw'
import type { ImportReport } from '../domain/backup'
import { canShareFiles, shareFile, textFile } from './share'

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

// Desktop browsers can share too, but there a download is what people expect.
const prefersShare = () => matchMedia('(pointer: coarse)').matches && canShareFiles(navigator)

// The backup is already out by now, so failing to record the date must not report it as failed.
const recordExport = () => markExported(db).catch(() => {})

// Opens the share sheet on phones and downloads elsewhere. Returns null when the person cancels.
async function backUp(share = prefersShare()): Promise<{ text: string; ok: boolean } | null> {
  try {
    const json = await snapshotJson(db)
    const name = `Pinansyus ${stamp()}`
    if (share) {
      const result = await shareFile(navigator, textFile(name, json))
      if (result === 'cancelled') return null
      if (result === 'shared') {
        await recordExport()
        notify('Backup shared.')
        return { text: `Shared ${name}.txt.`, ok: true }
      }
    }
    download(`${name}.json`, json)
    await recordExport()
    notify(`Exported ${name}.json.`)
    return { text: `Saved ${name}.json to your Downloads.`, ok: true }
  } catch {
    notify('Backup failed. Nothing was saved.')
    return { text: 'Backup failed. Nothing was saved.', ok: false }
  }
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
      <button onClick={() => void backUp()}>Back up now</button>
    </p>
  )
}

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`

const FRIENDLY = 'That file is not a Financius v9 backup, so nothing was changed.'

export function Backup() {
  const fileRef = useRef<HTMLInputElement>(null)
  const mergeRef = useRef<HTMLInputElement>(null)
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

  const share = prefersShare()

  async function onExport(viaShare: boolean) {
    const result = await backUp(viaShare)
    if (result) setMessage(result)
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

  async function onMerge(file: File) {
    setImporting(true)
    setMessage(null)
    try {
      const { added, updated } = await mergeBackup(db, await file.text())
      await mergeSeedDefaults(db, seedJson)
      const text = `Merged: ${plural(added, 'new record')}, ${plural(updated, 'updated record')}.`
      setMessage({ text, ok: true })
      notify(text)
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
        <button className="primary" onClick={() => void onExport(share)} disabled={!hasData || importing}>
          {share ? 'Share backup' : 'Export backup'}
        </button>
        {share && <button onClick={() => void onExport(false)} disabled={!hasData || importing}>Save to Downloads</button>}
        <button onClick={() => fileRef.current?.click()} disabled={importing} aria-busy={importing}>{importing ? 'Importing…' : 'Import backup'}</button>
        <button onClick={() => mergeRef.current?.click()} disabled={importing || !hasData}>Merge backup from another device</button>
        <input
          ref={mergeRef}
          type="file"
          accept="application/json,.json,text/plain,.txt"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void onMerge(f)
          }}
        />
        {importing && <div className="progress" role="progressbar" aria-label="Importing backup"><span /></div>}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json,text/plain,.txt"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void onImport(f)
          }}
        />
      </div>
      {message && <p className={message.ok ? 'muted' : 'error'} role="status">{message.text}</p>}
      {report && report.droppedCurrencies.length > 0 && (
        <details>
          <summary>What was changed during import</summary>
          <p>
            Duplicate currencies merged:{' '}
            {report.droppedCurrencies.map((c) => c.code).join(', ')}
          </p>
        </details>
      )}
    </>
  )
}