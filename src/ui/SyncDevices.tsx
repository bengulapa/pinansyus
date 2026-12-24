import { useEffect, useRef, useState } from 'react'
import { db } from '../db/db'
import { mergeBackup, snapshotJson } from '../db/service'
import { mergeSeedDefaults } from '../db/seed'
import seedJson from '../assets/seed.json?raw'
import { joinPairing, startPairing, type Pairing, type SyncCallbacks, type SyncStatus } from '../sync/peer'
import { notify } from './Backup'

type Role = 'host' | 'join'

const LABEL: Record<SyncStatus, string> = {
  connecting: 'Connecting…',
  syncing: 'Syncing…',
  done: 'Synced.',
  failed: 'Sync failed.',
}

// Two-step pairing by copy and paste: the first phone makes a code, the second phone answers with a
// reply code, and the phones then exchange and merge their data directly over the local network.
export function SyncDevices() {
  const [role, setRole] = useState<Role | null>(null)
  const [code, setCode] = useState('')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<{ status: SyncStatus; detail?: string } | null>(null)
  const pairing = useRef<Pairing | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => () => pairing.current?.close(), [])

  const callbacks: SyncCallbacks = {
    snapshot: () => snapshotJson(db),
    merge: async (json) => {
      const result = await mergeBackup(db, json)
      await mergeSeedDefaults(db, seedJson)
      return result
    },
    onStatus: (s, detail) => {
      setStatus({ status: s, detail })
      if (s === 'done') notify(`Synced: ${detail}.`)
    },
  }

  function reset() {
    pairing.current?.close()
    pairing.current = null
    setRole(null)
    setCode('')
    setInput('')
    setError('')
    setStatus(null)
    setBusy(false)
  }

  async function begin(next: Role) {
    setRole(next)
    setError('')
    if (next === 'host') {
      setBusy(true)
      try {
        pairing.current = await startPairing(callbacks)
        setCode(pairing.current.code)
      } catch {
        setError('Could not start. This browser may not support direct connections.')
      } finally {
        setBusy(false)
      }
    }
  }

  async function submit() {
    setError('')
    setBusy(true)
    try {
      if (role === 'host') await pairing.current?.accept?.(input)
      else {
        pairing.current = await joinPairing(input, callbacks)
        setCode(pairing.current.code)
        setInput('')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That code did not work.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy. Select the code and copy it by hand.')
    }
  }

  const share = () => navigator.share?.({ text: code }).catch(() => undefined)
  const finished = status?.status === 'done' || status?.status === 'failed'

  return (
    <section className="status">
      <h3>Sync with another phone</h3>
      <p className="muted">
        Connects the two phones directly over the same Wi-Fi and merges their data both ways. Nothing goes
        through a server.
      </p>
      {!role && (
        <div className="stack">
          <button onClick={() => void begin('host')}>Start on this phone</button>
          <button onClick={() => void begin('join')}>I have a code from the other phone</button>
        </div>
      )}
      {role === 'host' && (
        <>
          <p>1. Send this code to the other phone, then open <strong>Sync with another phone</strong> there and choose <em>I have a code</em>.</p>
          <textarea readOnly value={busy && !code ? 'Preparing…' : code} rows={4} onFocus={(e) => e.currentTarget.select()} aria-label="Pairing code" />
          <div className="stack">
            <button onClick={() => void copy()} disabled={!code}>{copied ? 'Copied' : 'Copy code'}</button>
            {typeof navigator.share === 'function' && <button onClick={() => void share()} disabled={!code}>Share code</button>}
          </div>
          <p>2. Paste the reply code from the other phone.</p>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} aria-label="Reply code" placeholder="PIN1.…" />
          <div className="stack">
            <button className="primary" onClick={() => void submit()} disabled={!input.trim() || busy || !code}>Connect and sync</button>
          </div>
        </>
      )}
      {role === 'join' && !code && (
        <>
          <p>Paste the code from the other phone.</p>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} aria-label="Pairing code" placeholder="PIN1.…" />
          <div className="stack">
            <button className="primary" onClick={() => void submit()} disabled={!input.trim() || busy}>{busy ? 'Working…' : 'Continue'}</button>
          </div>
        </>
      )}
      {role === 'join' && code && (
        <>
          <p>Send this reply code back to the first phone and paste it there. Keep this screen open.</p>
          <textarea readOnly value={code} rows={4} onFocus={(e) => e.currentTarget.select()} aria-label="Reply code" />
          <div className="stack">
            <button onClick={() => void copy()}>{copied ? 'Copied' : 'Copy reply code'}</button>
            {typeof navigator.share === 'function' && <button onClick={() => void share()}>Share reply code</button>}
          </div>
        </>
      )}
      {status && (
        <p className={status.status === 'failed' ? 'error' : 'muted'} role="status">
          {LABEL[status.status]} {status.detail}
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {role && (
        <div className="stack">
          <button onClick={reset}>{finished ? 'Done' : 'Cancel'}</button>
        </div>
      )}
    </section>
  )
}
