import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { Sheet } from './Sheet'
import { Keypad } from './Keypad'
import { recentIds, saveTransaction, setDeleted, suggestNotes } from '../db/transactions'
import { TagPicker } from './TagPicker'
import { evaluate, hasOperator } from '../domain/calc'
import { TransactionState, TransactionType, type Transaction } from '../domain/schema'
import type { Refs } from './refs'

const TYPES = [
  { value: TransactionType.Expense, label: 'Expense' },
  { value: TransactionType.Income, label: 'Income' },
  { value: TransactionType.Transfer, label: 'Transfer' },
]

const toLocalInput = (ms: number) => {
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000)
  return d.toISOString().slice(0, 16)
}

function Picker({
  label, value, onChange, items, recent,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  items: { id: string; title: string }[]
  recent: string[]
}) {
  const byId = new Map(items.map((i) => [i.id, i]))
  const recentItems = recent.map((id) => byId.get(id)).filter((i) => i !== undefined).slice(0, 5)
  const rest = items.filter((i) => !recentItems.includes(i)).sort((a, b) => a.title.localeCompare(b.title))
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {recentItems.length > 0 && (
          <optgroup label="Recent">
            {recentItems.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
          </optgroup>
        )}
        <optgroup label="All">
          {rest.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
        </optgroup>
      </select>
    </label>
  )
}

export function TransactionForm({
  refs, initial, onClose, onDeleted,
}: {
  refs: Refs
  initial: Transaction | null
  onClose: () => void
  onDeleted: (id: string) => void
}) {
  const all = useLiveQuery(() => db.transactions.toArray(), [])
  const [type, setType] = useState<number>(initial?.transaction_type ?? TransactionType.Expense)
  const [amountText, setAmountText] = useState(initial ? String(initial.amount / 100) : '')
  const [calcOpen, setCalcOpen] = useState(!initial)
  const [fromPick, setFrom] = useState(initial?.account_from_id ?? '')
  const [toPick, setTo] = useState(initial?.account_to_id ?? '')
  const [category, setCategory] = useState(initial?.category_id ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [tagIds, setTagIds] = useState(initial?.tag_ids ?? [])
  const [date, setDate] = useState(toLocalInput(initial?.date ?? Date.now()))
  const [pending, setPending] = useState(initial?.transaction_state === TransactionState.Pending)
  const [inReports, setInReports] = useState(initial?.include_in_reports ?? true)
  const [rateText, setRateText] = useState(initial && initial.exchange_rate !== 1 ? String(initial.exchange_rate) : '')
  const [error, setError] = useState<string | null>(null)
  const saving = useRef(false)
  const amountRef = useRef<HTMLButtonElement>(null)

  const isTransfer = type === TransactionType.Transfer
  const list = all ?? []
  // New transactions start on the accounts used last, so quick add needs no account taps.
  const recentFrom = recentIds(list, (t) => t.account_from_id).filter((id) => refs.accountById.has(id))
  const recentTo = recentIds(list, (t) => t.account_to_id).filter((id) => refs.accountById.has(id))
  const from = fromPick || (initial ? '' : (recentFrom[0] ?? refs.accounts[0]?.id ?? ''))
  const to = toPick || (initial ? '' : (recentTo.find((id) => id !== from) ?? refs.accounts.find((a) => a.id !== from)?.id ?? ''))
  const primaryId = type === TransactionType.Income ? to : from
  const primaryAcc = refs.accountById.get(primaryId)
  const fromCode = refs.accountById.get(from)?.currency_code
  const toCode = refs.accountById.get(to)?.currency_code
  const needsRate = isTransfer && !!fromCode && !!toCode && fromCode !== toCode
  const lastRate = needsRate
    ? list
        .filter(
          (t) =>
            t.transaction_type === TransactionType.Transfer &&
            t.exchange_rate !== 1 &&
            refs.accountById.get(t.account_from_id ?? '')?.currency_code === fromCode &&
            refs.accountById.get(t.account_to_id ?? '')?.currency_code === toCode,
        )
        .sort((a, b) => b.date - a.date)[0]?.exchange_rate
    : undefined
  const rate = Number(rateText || lastRate || 0)
  const amount = evaluate(amountText)
  const cents = Math.round((amount ?? 0) * 100)

  const accounts = refs.accounts.map((a) => ({ id: a.id, title: a.title }))
  const cats = refs.categories
    .filter((c) => c.transaction_type === type)
    .map((c) => ({ id: c.id, title: c.title }))
  const recentCat = recentIds(list.filter((t) => t.transaction_type === type), (t) => t.category_id)
  const recentCats = recentCat.map((id) => cats.find((c) => c.id === id)).filter((c) => c !== undefined).slice(0, 5)
  const suggestions = suggestNotes(list.filter((t) => t.transaction_type === type), note).filter((n) => n !== note)

  async function save() {
    if (saving.current) return
    saving.current = true
    setError(null)
    try {
      if (needsRate && !(rate > 0)) throw new Error('Enter a valid exchange rate.')
      await saveTransaction(db, {
        id: initial?.id,
        type,
        amount: cents,
        date: new Date(date).getTime(),
        accountFromId: from || null,
        accountToId: to || null,
        categoryId: category || null,
        tagIds,
        note,
        pending,
        includeInReports: inReports,
        exchangeRate: needsRate ? rate : 1,
      })
      onClose()
    } catch (e) {
      saving.current = false
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const amountOk = (amount ?? 0) > 0
  const accountsOk = isTransfer ? !!from && !!to && from !== to : !!primaryId
  const rateOk = !needsRate || rate > 0
  const dateOk = date !== ''
  const valid = amountOk && accountsOk && rateOk && dateOk
  const hint = !amountOk
    ? amountText && amount === null ? 'Finish the calculation.' : 'Enter an amount.'
    : !accountsOk ? (isTransfer && from && from === to ? 'Pick two different accounts.' : 'Pick an account.')
    : !rateOk ? 'Enter an exchange rate.'
    : !dateOk ? 'Enter a date.' : null

  const code = primaryAcc?.currency_code
  const moreOpen = !!initial && (pending || !inReports)

  return (
    <Sheet
      title={initial ? 'Edit transaction' : 'New transaction'}
      onClose={onClose}
      onCancel={onClose}
      footer={
        calcOpen ? (
          <Keypad
            value={amountText}
            onChange={setAmountText}
            onDone={() => {
              const v = evaluate(amountText)
              if (v !== null) setAmountText(String(v))
              setCalcOpen(false)
              amountRef.current?.focus()
            }}
          />
        ) : (
          <>
            {hint ? <p className="muted">{hint}</p> : error && <p className="error" role="alert">{error}</p>}
            <button className="primary" disabled={!valid} onClick={() => void save()}>Save</button>
          </>
        )
      }
    >
      <div className="seg" role="group" aria-label="Type">
        {TYPES.map((t) => (
          <button key={t.value} aria-pressed={type === t.value} className={type === t.value ? 'on' : ''} onClick={() => { setType(t.value); setCategory('') }}>
            {t.label}
          </button>
        ))}
      </div>

      <button ref={amountRef} data-autofocus={initial ? undefined : true} className="amount" onClick={() => setCalcOpen(true)} aria-label={`Amount ${amountText || 'empty'}. Edit with calculator`}>
        <span className={amountText ? '' : 'placeholder'}>{amountText || '0.00'}</span>
        {amountText && hasOperator(amountText) && amount !== null && <small>= {fmtAmount(refs, amount, code)}</small>}
      </button>
      {code && amount !== null && !hasOperator(amountText) && amountText && <small className="preview">{fmtAmount(refs, amount, code)}</small>}

      {type !== TransactionType.Income && (
        <Picker label={isTransfer ? 'From account' : 'Account'} value={from} onChange={setFrom} items={accounts} recent={recentFrom} />
      )}
      {type !== TransactionType.Expense && (
        <Picker label={isTransfer ? 'To account' : 'Account'} value={to} onChange={setTo} items={accounts} recent={recentTo} />
      )}
      {needsRate && (
        <label>
          Exchange rate: 1 {fromCode} = ? {toCode}
          <input inputMode="decimal" value={rateText} placeholder={lastRate ? String(lastRate) : 'Required'} onChange={(e) => setRateText(e.target.value)} />
          {rate > 0 && cents > 0 && <small className="preview">{fmtAmount(refs, amount ?? 0, fromCode)} → {fmtAmount(refs, Math.round(cents * rate) / 100, toCode)}</small>}
        </label>
      )}
      {!isTransfer && recentCats.length > 0 && (
        <div className="chips" role="group" aria-label="Recent categories">
          {recentCats.map((c) => (
            <button key={c.id} aria-pressed={category === c.id} className={category === c.id ? 'on' : ''} onClick={() => setCategory(category === c.id ? '' : c.id)}>{c.title}</button>
          ))}
        </div>
      )}
      {!isTransfer && <Picker label="Category" value={category} onChange={setCategory} items={cats} recent={recentCat} />}

      <label>
        Note
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {suggestions.length > 0 && (
        <div className="chips" role="group" aria-label="Note suggestions">
          {suggestions.map((s) => <button key={s} onClick={() => setNote(s)}>{s}</button>)}
        </div>
      )}

      <TagPicker refs={refs} selected={tagIds} onChange={setTagIds} />

      <details className="moreopts" open={moreOpen}>
        <summary>More options</summary>
        <label>
          Date
          <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="check"><input type="checkbox" checked={pending} onChange={(e) => setPending(e.target.checked)} /> Pending</label>
        <label className="check"><input type="checkbox" checked={inReports} onChange={(e) => setInReports(e.target.checked)} /> Include in reports</label>
      </details>

      {initial && (
        <div className="zone">
          <button className="danger" onClick={() => { void setDeleted(db, initial.id, true); onDeleted(initial.id); onClose() }}>
            Delete transaction
          </button>
        </div>
      )}
    </Sheet>
  )
}

function fmtAmount(refs: Refs, value: number, code: string | undefined) {
  return code ? refs.money(Math.round(value * 100), code) : value.toFixed(2)
}
