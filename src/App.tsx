import { useEffect, useState } from 'react'
import { db } from './db/db'
import { setEntityDeleted } from './db/entities'
import { setDeleted } from './db/transactions'
import type { Account, Category, Tag, Transaction } from './domain/schema'
import { Accounts } from './ui/Accounts'
import { UpdatePrompt } from './ui/UpdatePrompt'
import { ExportBanner } from './ui/Backup'
import { AccountForm, CategoryForm, TagForm } from './ui/EntityForms'
import { useBackLayer } from './ui/useBackLayer'
import { Settings, type SettingsPage } from './ui/Settings'
import { TransactionForm } from './ui/TransactionForm'
import { Overview } from './ui/Overview'
import type { Period } from './domain/period'
import { Transactions } from './ui/Transactions'
import { NO_FILTER } from './domain/filter'
import { useRefs } from './ui/refs'
import { PlusIcon, SettingsIcon } from './ui/Icons'
import './App.css'

type Tab = 'overview' | 'transactions' | 'accounts'
type EntityEdit = { kind: 'account'; item: Account | null } | { kind: 'category'; item: Category | null } | { kind: 'tag'; item: Tag | null }
interface Toast { text: string; undo?: () => void }

export default function App() {
  const refs = useRefs()
  const [tab, setTab] = useState<Tab>('overview')
  const [period, setPeriod] = useState<Period>({ unit: 'month', anchor: Date.now() })
  const [filter, setFilter] = useState(NO_FILTER)
  const [editing, setEditing] = useState<Transaction | 'new' | null>(null)
  const [settings, setSettings] = useState<SettingsPage | null>(null)
  useBackLayer(settings !== null, () => setSettings(null))
  const [entity, setEntity] = useState<EntityEdit | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  useEffect(() => {
    const on = (e: Event) => setToast({ text: (e as CustomEvent<string>).detail })
    window.addEventListener('pinansyus:toast', on)
    return () => window.removeEventListener('pinansyus:toast', on)
  }, [])

  // The toast waits while it is hovered or focused, so Undo is never pulled away mid-reach.
  const [toastHeld, setToastHeld] = useState(false)
  useEffect(() => setToastHeld(false), [toast])
  useEffect(() => {
    if (!toast || toastHeld) return
    const timer = setTimeout(() => setToast(null), 8000)
    return () => clearTimeout(timer)
  }, [toast, toastHeld])

  if (!refs) return null

  const sheetOpen = !!editing || !!entity

  function deleteEntity(table: 'accounts' | 'categories' | 'tags', id: string, label: string) {
    void setEntityDeleted(db, table, id, true)
    setToast({ text: `Deleted ${label}.`, undo: () => void setEntityDeleted(db, table, id, false) })
  }

  return (
    <>
      <UpdatePrompt />
      <main inert={sheetOpen}>
        <div className="titlebar">
          <h1 className="app-title">Pinansyus</h1>
          <button className="gear" aria-label="Settings" onClick={() => setSettings('menu')}><SettingsIcon /></button>
        </div>
        {settings && (
          <Settings refs={refs} page={settings} onPage={setSettings} onClose={() => setSettings(null)} onEditCategory={(item) => setEntity({ kind: 'category', item })} onEditTag={(item) => setEntity({ kind: 'tag', item })} />
        )}
        {!settings && (tab === 'overview' || tab === 'transactions') && <ExportBanner />}
        {!settings && tab === 'overview' && <Overview refs={refs} period={period} onPeriod={setPeriod} onOpenAccounts={() => setTab('accounts')} />}
        {!settings && tab === 'transactions' && <Transactions refs={refs} period={period} onPeriod={setPeriod} filter={filter} onFilter={setFilter} onEdit={setEditing} onSetup={() => setTab('accounts')} onImport={() => setSettings('backup')} />}
        {!settings && tab === 'accounts' && (
          <Accounts
            refs={refs}
            onEdit={(item) => setEntity({ kind: 'account', item })}
            onAdd={() => setEntity({ kind: 'account', item: null })}
            onImport={() => setSettings('backup')}
          />
        )}

        {!settings && (tab === 'overview' || tab === 'transactions') && refs.accounts.length > 0 && (
          <button className="fab" aria-label="Add transaction" onClick={() => setEditing('new')}><PlusIcon /></button>
        )}
        {!settings && tab === 'accounts' && refs.accounts.length > 0 && (
          <button className="fab" aria-label="Add account" onClick={() => setEntity({ kind: 'account', item: null })}><PlusIcon /></button>
        )}

        <div role="status">
          {toast && (
            <div className="toast" onPointerEnter={() => setToastHeld(true)} onPointerLeave={() => setToastHeld(false)} onFocus={() => setToastHeld(true)} onBlur={() => setToastHeld(false)}>
              {toast.text}
              {toast.undo && <button onClick={() => { toast.undo?.(); setToast(null) }}>Undo</button>}
            </div>
          )}
        </div>

        <nav className="tabs" aria-label="Sections">
          {(['overview', 'transactions', 'accounts'] as const).map((t) => (
            <button key={t} className={!settings && tab === t ? 'on' : ''} aria-current={!settings && tab === t ? 'page' : undefined} onClick={() => { setSettings(null); setTab(t) }}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
      </main>

      {entity?.kind === 'account' && (
        <AccountForm
          key={entity.item?.id ?? 'new'}
          refs={refs}
          initial={entity.item}
          onClose={() => setEntity(null)}
          onDelete={(a) => deleteEntity('accounts', a.id, a.title)}
        />
      )}
      {entity?.kind === 'category' && (
        <CategoryForm
          key={entity.item?.id ?? 'new'}
          initial={entity.item}
          defaultType={1}
          onClose={() => setEntity(null)}
          onDelete={(c) => deleteEntity('categories', c.id, c.title)}
        />
      )}

      {entity?.kind === 'tag' && (
        <TagForm
          key={entity.item?.id ?? 'new'}
          initial={entity.item}
          onClose={() => setEntity(null)}
          onDelete={(t) => deleteEntity('tags', t.id, t.title)}
        />
      )}

      {editing && (
        <TransactionForm
          key={editing === 'new' ? 'new' : editing.id}
          refs={refs}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onDeleted={(id) =>
            setToast({ text: 'Deleted transaction.', undo: () => void setDeleted(db, id, false) })
          }
        />
      )}
    </>
  )
}
