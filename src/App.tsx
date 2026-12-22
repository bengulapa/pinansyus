import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db/db'
import { exportBackup, importBackup } from './db/service'
import { computeBalances } from './domain/balances'
import { formatAmount } from './domain/money'
import { ModelState } from './domain/schema'
import type { ImportReport } from './domain/backup'
import './App.css'

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')

export default function App() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [report, setReport] = useState<ImportReport | null>(null)

  const accounts = useLiveQuery(() => db.accounts.toArray(), [])
  const currencies = useLiveQuery(() => db.currencies.toArray(), [])
  const transactions = useLiveQuery(() => db.transactions.toArray(), [])
  const lastExport = useLiveQuery(() => db.meta.get('lastExportedAt'), [])

  const balances = transactions ? computeBalances(transactions) : new Map<string, number>()
  const fmtByCode = new Map((currencies ?? []).map((c) => [c.code, c]))
  const active = (accounts ?? [])
    .filter((a) => a.model_state === ModelState.Active)
    .sort((a, b) => a.title.localeCompare(b.title))

  const days =
    typeof lastExport?.value === 'number'
      ? Math.floor((Date.now() - lastExport.value) / 86_400_000)
      : null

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

  async function onExport() {
    download(`Pinansyus ${stamp()}.json`, await exportBackup(db))
  }

  return (
    <main>
      <h1>Pinansyus</h1>

      {(transactions?.length ?? 0) > 0 && (days === null || days >= 7) && (
        <p className="banner">
          {days === null ? 'You have never exported a backup.' : `Last export ${days} days ago.`}{' '}
          <button onClick={onExport}>Export now</button>
        </p>
      )}

      <div className="row">
        <button onClick={() => fileRef.current?.click()}>Import backup</button>
        <button onClick={onExport} disabled={!transactions?.length}>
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

      <h2>Accounts</h2>
      {active.length === 0 ? (
        <p>No data yet. Import a Financius v9 backup to begin.</p>
      ) : (
        <ul className="accounts">
          {active.map((a) => {
            const cur = fmtByCode.get(a.currency_code)
            const bal = balances.get(a.id) ?? 0
            return (
              <li key={a.id}>
                <span>{a.title}</span>
                <span>
                  {cur ? formatAmount(bal, cur) : `${(bal / 100).toFixed(2)} ${a.currency_code}`}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
