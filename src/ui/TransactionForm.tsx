import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { recentIds, saveTransaction, setDeleted, suggestNotes } from '../db/transactions'
import { formatAmount, parseAmount } from '../domain/money'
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
  const [from, setFrom] = useState(initial?.account_from_id ?? '')
  const [to, setTo] = useState(initial?.account_to_id ?? '')
  const [category, setCategory] = useState(initial?.category_id ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [date, setDate] = useState(toLocalInput(initial?.date ?? Date.now()))
  const [pending, setPending] = useState(initial?.transaction_state === TransactionState.Pending)
  const [inReports, setInReports] = useState(initial?.include_in_reports ?? true)
  const [rateText, setRateText] = useState(String(initial?.exchange_rate ?? 1))
  const [error, setError] = useState<string | null>(null)

  const isTransfer = type === TransactionType.Transfer
  const primaryId = type === TransactionType.Income ? to : from
  const primaryAcc = refs.accountById.get(primaryId)
  const fromCode = refs.accountById.get(from)?.currency_code
  const toCode = refs.accountById.get(to)?.currency_code
  const needsRate = isTransfer && fromCode && toCode && fromCode !== toCode

  const accounts = refs.accounts.map((a) => ({ id: a.id, title: a.title }))
  const cats = refs.categories
    .filter((c) => c.transaction_type === type)
    .map((c) => ({ id: c.id, title: c.title }))
  const list = all ?? []
  const recentFrom = recentIds(list, (t) => t.account_from_id)
  const recentTo = recentIds(list, (t) => t.account_to_id)
  const recentCat = recentIds(list.filter((t) => t.transaction_type === type), (t) => t.category_id)
  const suggestions = suggestNotes(list.filter((t) => t.transaction_type === type), note).filter((n) => n !== note)

  async function save() {
    try {
      const rate = Number(rateText)
      if (needsRate && !(rate > 0)) throw new Error('Enter a valid exchange rate.')
      await saveTransaction(db, {
        id: initial?.id,
        type,
        amount: parseAmount(amountText) ?? 0,
        date: new Date(date).getTime(),
        accountFromId: from || null,
        accountToId: to || null,
        categoryId: category || null,
        note,
        pending,
        includeInReports: inReports,
        exchangeRate: needsRate ? rate : 1,
      })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const amountOk = (parseAmount(amountText) ?? 0) > 0
  const accountsOk = isTransfer ? !!from && !!to && from !== to : !!primaryId
  const rateOk = !needsRate || Number(rateText) > 0
  const valid = amountOk && accountsOk && rateOk
  const hint = !amountOk ? 'Enter an amount.' : !accountsOk ? (isTransfer && from && from === to ? 'Pick two different accounts.' : 'Pick an account.') : !rateOk ? 'Enter an exchange rate.' : null

  const preview = primaryAcc ? parseAmount(amountText) : null

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={initial ? 'Edit transaction' : 'New transaction'}>
      <header className="bar">
        <strong>{initial ? 'Edit transaction' : 'New transaction'}</strong>
      </header>
      <div className="body">

      <div className="seg">
        {TYPES.map((t) => (
          <button key={t.value} className={type === t.value ? 'on' : ''} onClick={() => { setType(t.value); setCategory('') }}>
            {t.label}
          </button>
        ))}
      </div>

      <input
        className="amount"
        inputMode="decimal"
        placeholder="0.00"
        autoFocus
        value={amountText}
        onChange={(e) => setAmountText(e.target.value)}
        aria-label="Amount"
      />
      {primaryAcc && preview !== null && (
        <small>{formatAmount(preview, refs.currencyByCode.get(primaryAcc.currency_code) ?? { symbol: '', symbol_position: 0, decimal_separator: '.', group_separator: ',', decimal_count: 2 })}</small>
      )}

      {type !== TransactionType.Income && (
        <Picker label={isTransfer ? 'From account' : 'Account'} value={from} onChange={setFrom} items={accounts} recent={recentFrom} />
      )}
      {type !== TransactionType.Expense && (
        <Picker label={isTransfer ? 'To account' : 'Account'} value={to} onChange={setTo} items={accounts} recent={recentTo} />
      )}
      {needsRate && (
        <label>
          Exchange rate: 1 {fromCode} = ? {toCode} (check before saving)
          <input inputMode="decimal" value={rateText} onChange={(e) => setRateText(e.target.value)} />
        </label>
      )}
      {!isTransfer && <Picker label="Category" value={category} onChange={setCategory} items={cats} recent={recentCat} />}

      <label>
        Note
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {suggestions.length > 0 && (
        <div className="chips">
          {suggestions.map((s) => <button key={s} onClick={() => setNote(s)}>{s}</button>)}
        </div>
      )}

      <label>
        Date
        <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="check"><input type="checkbox" checked={pending} onChange={(e) => setPending(e.target.checked)} /> Pending</label>
      <label className="check"><input type="checkbox" checked={inReports} onChange={(e) => setInReports(e.target.checked)} /> Include in reports</label>

      </div>
      <footer className="foot">
        {error && <p className="error" role="alert">{error}</p>}
        {!error && hint && <p className="muted">{hint}</p>}
        <button className="primary" disabled={!valid} onClick={() => void save()}>Save</button>
        <button onClick={onClose}>Cancel</button>
        {initial && (
          <button className="danger" onClick={() => { void setDeleted(db, initial.id, true); onDeleted(initial.id); onClose() }}>
            Delete
          </button>
        )}
      </footer>
    </div>
  )
}
