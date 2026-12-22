import { useState } from 'react'
import { db } from '../db/db'
import { saveAccount, saveCategory, setEntityDeleted } from '../db/entities'
import { ModelState, TransactionType, type Account, type Category } from '../domain/schema'
import type { Refs } from './refs'

function Sheet({
  title, onClose, onSave, onDelete, error, children,
}: {
  title: string
  onClose: () => void
  onSave: () => void
  onDelete?: () => void
  error: string | null
  children: React.ReactNode
}) {
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <header className="bar">
        <strong>{title}</strong>
      </header>
      <div className="body">{children}</div>
      <footer className="foot">
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" onClick={onSave}>Save</button>
        <button onClick={onClose}>Cancel</button>
        {onDelete && <button className="danger" onClick={onDelete}>Delete</button>}
      </footer>
    </div>
  )
}

export function AccountForm({
  refs, initial, onClose,
}: { refs: Refs; initial: Account | null; onClose: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [code, setCode] = useState(initial?.currency_code ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [totals, setTotals] = useState(initial?.include_in_totals ?? true)
  const [error, setError] = useState<string | null>(null)
  const codes = [...refs.currencyByCode.keys()].sort()

  async function save() {
    try {
      await saveAccount(db, { id: initial?.id, title, currencyCode: code, note, includeInTotals: totals })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <Sheet
      title={initial ? 'Edit account' : 'New account'}
      onClose={onClose}
      onSave={() => void save()}
      onDelete={initial ? () => { void setEntityDeleted(db, 'accounts', initial.id, true); onClose() } : undefined}
      error={error}
    >
      <label>Name<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label>
        Currency
        <select value={code} disabled={!!initial} onChange={(e) => setCode(e.target.value)}>
          <option value="">—</option>
          {codes.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <label>Note<input value={note ?? ''} onChange={(e) => setNote(e.target.value)} /></label>
      <label className="check">
        <input type="checkbox" checked={totals} onChange={(e) => setTotals(e.target.checked)} />
        Include in totals
      </label>
    </Sheet>
  )
}

export function CategoryForm({
  initial, defaultType, onClose,
}: { initial: Category | null; defaultType: number; onClose: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [type, setType] = useState(initial?.transaction_type ?? defaultType)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    try {
      await saveCategory(db, { id: initial?.id, title, type, color: initial?.color ?? 0 })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <Sheet
      title={initial ? 'Edit category' : 'New category'}
      onClose={onClose}
      onSave={() => void save()}
      onDelete={initial ? () => { void setEntityDeleted(db, 'categories', initial.id, true); onClose() } : undefined}
      error={error}
    >
      {!initial && (
        <div className="seg">
          <button className={type === TransactionType.Expense ? 'on' : ''} onClick={() => setType(TransactionType.Expense)}>Expense</button>
          <button className={type === TransactionType.Income ? 'on' : ''} onClick={() => setType(TransactionType.Income)}>Income</button>
        </div>
      )}
      <label>Name<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
    </Sheet>
  )
}

export function Categories({ refs, onEdit }: { refs: Refs; onEdit: (c: Category) => void }) {
  const groups = [
    ['Expense', TransactionType.Expense],
    ['Income', TransactionType.Income],
  ] as const
  return (
    <>
      {groups.map(([label, type]) => (
        <section key={type}>
          <h2>{label}</h2>
          <ul className="list">
            {refs.categories
              .filter((c) => c.transaction_type === type && c.model_state === ModelState.Active)
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((c) => (
                <li key={c.id} onClick={() => onEdit(c)}><span>{c.title}</span></li>
              ))}
          </ul>
        </section>
      ))}
    </>
  )
}
