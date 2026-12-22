import { Fragment, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { periodRange, type Period } from '../domain/period'
import { PeriodBar } from './PeriodBar'
import { ModelState, TransactionState, TransactionType, type Transaction } from '../domain/schema'
import type { Refs } from './refs'
import { TransferIcon } from './TransferIcon'

const PAGE = 100

function dayLabel(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

export function Transactions({ refs, period, onPeriod, onEdit, onSetup, onImport }: { refs: Refs; period: Period; onPeriod: (p: Period) => void; onEdit: (t: Transaction) => void; onSetup: () => void; onImport: () => void }) {
  const [limit, setLimit] = useState(PAGE)
  const [start, end] = periodRange(period)
  const inRange = () => db.transactions.where('date').between(Number.isFinite(start) ? start : -8.64e15, Number.isFinite(end) ? end : 8.64e15, true, false).and((t) => t.model_state === ModelState.Active)
  const total = useLiveQuery(() => inRange().count(), [start, end])
  const rows = useLiveQuery(() => inRange().reverse().limit(limit).toArray(), [start, end, limit])
  const everything = useLiveQuery(() => db.transactions.count(), [])

  if (!rows) return null
  const bar = <PeriodBar period={period} onChange={(p) => { setLimit(PAGE); onPeriod(p) }} />
  if (rows.length === 0 && (everything ?? 0) > 0) return <>{bar}<p className="empty">No transactions in this period.</p></>
  if (rows.length === 0) {
    return refs.accounts.length === 0 ? (
      <div className="empty">
        <p>Add an account first, then you can record transactions.</p>
        <div className="row center">
          <button className="primary" onClick={onSetup}>Add an account</button>
          <button onClick={onImport}>Import a backup</button>
        </div>
      </div>
    ) : (
      <div className="empty">
        <p>No transactions yet. Tap + to add one.</p>
        <div className="row center">
          <button onClick={onImport}>Import a backup</button>
        </div>
      </div>
    )
  }

  let lastDay = ''
  return (
    <>
      {bar}
      <ul className="list tx">
        {rows.map((t) => {
          const day = dayLabel(t.date)
          const header = day !== lastDay ? <li key={'d' + t.id} className="day">{day}</li> : null
          lastDay = day
          const from = t.account_from_id ? refs.accountById.get(t.account_from_id) : undefined
          const to = t.account_to_id ? refs.accountById.get(t.account_to_id) : undefined
          const cat = t.category_id ? refs.categoryById.get(t.category_id) : undefined
          const isTransfer = t.transaction_type === TransactionType.Transfer
          const sign = t.transaction_type === TransactionType.Expense ? -1 : t.transaction_type === TransactionType.Income ? 1 : 0
          const code = (t.transaction_type === TransactionType.Income ? to : from ?? to)?.currency_code ?? ''
          const pending = t.transaction_state === TransactionState.Pending
          const converted =
            isTransfer && from && to && from.currency_code !== to.currency_code
              ? refs.money(Math.round(t.amount * t.exchange_rate), to.currency_code)
              : null
          return (
            <Fragment key={t.id}>
              {header}
              <li className="item">
              <button className={`line${pending ? ' pending-row' : ''}`} onClick={() => onEdit(t)}>
                <span className="main">
                  <span className="title">{t.note || cat?.title || (isTransfer ? 'Transfer' : 'Uncategorized')}</span>
                  <span className="meta">
                    {isTransfer ? (
                      <>{from?.title ?? '?'} <TransferIcon /> {to?.title ?? '?'}</>
                    ) : [t.note ? (cat?.title ?? 'Uncategorized') : '', (from ?? to)?.title ?? ''].filter(Boolean).join(' · ')}
                  </span>
                  {(pending || !t.include_in_reports) && (
                    <span className="badges">
                      {pending && <span className="badge">Pending</span>}
                      {!t.include_in_reports && <span className="badge hidden">Not in reports</span>}
                    </span>
                  )}
                </span>
                <span className={`amt ${sign < 0 ? 'neg' : sign > 0 ? 'pos' : ''}`}>
                  {refs.money(t.amount * (sign || 1), code)}
                  {converted && <small><TransferIcon size={12} /> {converted}</small>}
                </span>
              </button>
              </li>
            </Fragment>
          )
        })}
      </ul>
      {(total ?? 0) > rows.length && <button onClick={() => setLimit(limit + PAGE)}>Load more</button>}
    </>
  )
}
