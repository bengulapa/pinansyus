import { useState } from 'react'
import { db } from './db/db'
import { setDeleted } from './db/transactions'
import type { Transaction } from './domain/schema'
import { Accounts } from './ui/Accounts'
import { Backup, ExportBanner } from './ui/Backup'
import { TransactionForm } from './ui/TransactionForm'
import { Transactions } from './ui/Transactions'
import { useRefs } from './ui/refs'
import './App.css'

type Tab = 'transactions' | 'accounts' | 'backup'

export default function App() {
  const refs = useRefs()
  const [tab, setTab] = useState<Tab>('transactions')
  const [editing, setEditing] = useState<Transaction | 'new' | null>(null)
  const [undoId, setUndoId] = useState<string | null>(null)

  if (!refs) return null

  return (
    <main>
      <h1>Pinansyus</h1>
      <ExportBanner />
      {tab === 'transactions' && <Transactions refs={refs} onEdit={setEditing} />}
      {tab === 'accounts' && <Accounts refs={refs} />}
      {tab === 'backup' && <Backup />}

      {tab === 'transactions' && refs.accounts.length > 0 && (
        <button className="fab" aria-label="Add transaction" onClick={() => setEditing('new')}>+</button>
      )}

      {undoId && (
        <div className="toast">
          Deleted.{' '}
          <button onClick={() => { void setDeleted(db, undoId, false); setUndoId(null) }}>Undo</button>
        </div>
      )}

      <nav className="tabs">
        {(['transactions', 'accounts', 'backup'] as const).map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      {editing && (
        <TransactionForm
          key={editing === 'new' ? 'new' : editing.id}
          refs={refs}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onDeleted={setUndoId}
        />
      )}
    </main>
  )
}
