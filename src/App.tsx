import { useState } from 'react'
import { db } from './db/db'
import { setDeleted } from './db/transactions'
import type { Account, Category, Transaction } from './domain/schema'
import { Accounts } from './ui/Accounts'
import { Backup, ExportBanner } from './ui/Backup'
import { AccountForm, CategoryForm, Categories } from './ui/EntityForms'
import { TransactionForm } from './ui/TransactionForm'
import { Transactions } from './ui/Transactions'
import { useRefs } from './ui/refs'
import './App.css'

type Tab = 'transactions' | 'accounts' | 'categories' | 'backup'
type EntityEdit = { kind: 'account'; item: Account | null } | { kind: 'category'; item: Category | null }

export default function App() {
  const refs = useRefs()
  const [tab, setTab] = useState<Tab>('transactions')
  const [editing, setEditing] = useState<Transaction | 'new' | null>(null)
  const [entity, setEntity] = useState<EntityEdit | null>(null)
  const [undoId, setUndoId] = useState<string | null>(null)

  if (!refs) return null

  return (
    <main>
      <h1 className="app-title">Pinansyus</h1>
      {(tab === 'backup' || tab === 'transactions') && <ExportBanner />}
      {tab === 'transactions' && <Transactions refs={refs} onEdit={setEditing} />}
      {tab === 'accounts' && <Accounts refs={refs} onEdit={(item) => setEntity({ kind: 'account', item })} />}
      {tab === 'categories' && <Categories refs={refs} onEdit={(item) => setEntity({ kind: 'category', item })} />}
      {tab === 'backup' && <Backup />}

      {tab === 'transactions' && refs.accounts.length > 0 && (
        <button className="fab" aria-label="Add transaction" onClick={() => setEditing('new')}>+</button>
      )}

      {(tab === 'accounts' || tab === 'categories') && (
        <button className="fab" aria-label="Add" onClick={() => setEntity({ kind: tab === 'accounts' ? 'account' : 'category', item: null })}>+</button>
      )}

      {undoId && (
        <div className="toast">
          Deleted.{' '}
          <button onClick={() => { void setDeleted(db, undoId, false); setUndoId(null) }}>Undo</button>
        </div>
      )}

      <nav className="tabs">
        {(['transactions', 'accounts', 'categories', 'backup'] as const).map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      {entity?.kind === 'account' && (
        <AccountForm key={entity.item?.id ?? 'new'} refs={refs} initial={entity.item} onClose={() => setEntity(null)} />
      )}
      {entity?.kind === 'category' && (
        <CategoryForm key={entity.item?.id ?? 'new'} initial={entity.item} defaultType={1} onClose={() => setEntity(null)} />
      )}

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
