import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { saveAccount, saveCategory } from '../db/entities'
import { ModelState, TransactionType, type Account, type Category } from '../domain/schema'
import type { Refs } from './refs'
import { Sheet } from './Sheet'
import { CATEGORY_COLORS, colorName, colorToCss } from '../domain/colors'

function Footer({ error, valid, onSave }: { error: string | null; valid: boolean; onSave: () => void }) {
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={!valid} onClick={onSave}>Save</button>
    </>
  )
}

function DeleteZone({ what, note, onDelete }: { what: string; note: string; onDelete: () => void }) {
  return (
    <div className="zone">
      <p className="muted">{note}</p>
      <button className="danger" onClick={onDelete}>Delete {what}</button>
    </div>
  )
}

export function AccountForm({
  refs, initial, onClose, onDelete,
}: { refs: Refs; initial: Account | null; onClose: () => void; onDelete: (a: Account) => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [code, setCode] = useState(initial?.currency_code ?? (refs.defaultCurrency ?? ''))
  const [note, setNote] = useState(initial?.note ?? '')
  const [totals, setTotals] = useState(initial?.include_in_totals ?? true)
  const [error, setError] = useState<string | null>(null)
  const codes = [...refs.currencyByCode.keys()].sort()
  const saving = useRef(false)

  async function save() {
    if (saving.current) return
    saving.current = true
    try {
      await saveAccount(db, { id: initial?.id, title, currencyCode: code, note, includeInTotals: totals })
      onClose()
    } catch (e) {
      saving.current = false
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <Sheet
      onCancel={onClose}
      title={initial ? 'Edit account' : 'New account'}
      onClose={onClose}
      footer={<Footer error={error} valid={!!title.trim() && !!code} onSave={() => void save()} />}
    >
      <label>Name<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label>
        Currency{initial && <small>Can't change after creation.</small>}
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
      {initial && (
        <DeleteZone what="account" note="Its transactions stay in your history and keep its name." onDelete={() => { onDelete(initial); onClose() }} />
      )}
    </Sheet>
  )
}

export function CategoryForm({
  initial, defaultType, onClose, onDelete,
}: { initial: Category | null; defaultType: number; onClose: () => void; onDelete: (c: Category) => void }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [type, setType] = useState(initial?.transaction_type ?? defaultType)
  const [color, setColor] = useState(initial?.color || CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)])
  const [error, setError] = useState<string | null>(null)
  const saving = useRef(false)

  async function save() {
    if (saving.current) return
    saving.current = true
    try {
      await saveCategory(db, { id: initial?.id, title, type, color })
      onClose()
    } catch (e) {
      saving.current = false
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <Sheet
      onCancel={onClose}
      title={initial ? 'Edit category' : 'New category'}
      onClose={onClose}
      footer={<Footer error={error} valid={!!title.trim()} onSave={() => void save()} />}
    >
      {!initial && (
        <div className="seg" role="group" aria-label="Type">
          <button aria-pressed={type === TransactionType.Expense} className={type === TransactionType.Expense ? 'on' : ''} onClick={() => setType(TransactionType.Expense)}>Expense</button>
          <button aria-pressed={type === TransactionType.Income} className={type === TransactionType.Income ? 'on' : ''} onClick={() => setType(TransactionType.Income)}>Income</button>
        </div>
      )}
      <label>Name<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <fieldset className="colors">
        <legend>Color</legend>
        {CATEGORY_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className={c === color ? 'swatch on' : 'swatch'}
            style={{ background: colorToCss(c) }}
            aria-label={colorName(c)}
            aria-pressed={c === color}
            onClick={() => setColor(c)}
          />
        ))}
      </fieldset>
      {initial && (
        <DeleteZone what="category" note="Its transactions stay in your history and keep its name." onDelete={() => { onDelete(initial); onClose() }} />
      )}
    </Sheet>
  )
}

export function Categories({ refs, onEdit }: { refs: Refs; onEdit: (c: Category) => void }) {
  const counts = useLiveQuery(async () => {
    const m = new Map<string, number>()
    await db.transactions.each((t) => {
      if (t.model_state === ModelState.Active && t.category_id) m.set(t.category_id, (m.get(t.category_id) ?? 0) + 1)
    })
    return m
  }, []) ?? new Map<string, number>()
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
                <li key={c.id}><button className="rowbtn" onClick={() => onEdit(c)}><span className="titled"><i className="dot" style={{ background: colorToCss(c.color) }} />{c.title}</span><span className="muted">{counts.get(c.id) ?? 0}</span></button></li>
              ))}
          </ul>
        </section>
      ))}
    </>
  )
}
