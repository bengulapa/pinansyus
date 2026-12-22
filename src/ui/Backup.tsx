import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { exportBackup, importBackup } from '../db/service'
import type { ImportReport } from '../domain/backup'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')

export async function exportNow() {
  download(`Pinansyus ${stamp()}.json`, await exportBackup(db))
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

export function Backup() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [report, setReport] = useState<ImportReport | null>(null)
  const count = useLiveQuery(() => db.transactions.count(), [])

  async function onImport(file: File) {
    if (
      (await db.transactions.count()) > 0 &&
      !confirm('Replace ALL current data with this file? A snapshot of the current data will be downloaded first.')
    ) {
      return
    }
    try {
      const { report, snapshot } = await importBackup(db, await file.text())
      if (snapshot) download(`pinansyus-snapshot-${stamp()}.json`, snapshot)
      setReport(report)
      setMessage('Import complete.')
      await navigator.storage?.persist?.()
    } catch (e) {
      setMessage(`Import failed: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  return (
    <>
      <div className="row">
        <button onClick={() => fileRef.current?.click()}>Import backup</button>
        <button onClick={() => void exportNow()} disabled={!count}>
          Export backup
        </button>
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
      {message && <p>{message}</p>}
      {report && (report.droppedCurrencies.length > 0 || report.droppedTags > 0) && (
        <details>
          <summary>Import report</summary>
          <p>
            Merged duplicate currencies:{' '}
            {report.droppedCurrencies.map((c) => `${c.code} (${c.symbol})`).join(', ') || 'none'}
          </p>
          <p>Tags not imported: {report.droppedTags}</p>
        </details>
      )}
    </>
  )
}
