import { Fragment, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { NO_FILTER, isFiltering, matcher, type TxFilter } from '../domain/filter'
import { periodLabel, periodRange, type Period } from '../domain/period'
import { PeriodBar } from './PeriodBar'
import { TransactionFilters } from './TransactionFilters'
import { ModelState, TransactionState, TransactionType, type Transaction } from '../domain/schema'
import type { Refs } from './refs'
import { TransferIcon } from './TransferIcon'

const PAGE = 100

function dayLabel(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

export function Transactions({ refs, period, onPeriod, filter, onFilter, onEdit, onSetup, onImport }: { refs: Refs; period: Period; onPeriod: (p: Period) => void; filter: TxFilter; onFilter: (f: TxFilter) => void; onEdit: (t: Transaction) => void; onSetup: () => void; onImport: () => void }) {
  const [limit, setLimit] = useState(PAGE)
  const [start, end] = periodRange(period)
  const inRange = useLiveQuery(
    () => db.transactions.where('date').between(Number.isFinite(start) ? start : -8.64e15, Number.isFinite(end) ? end : 8.64e15, true, false).and((t) => t.model_state === ModelState.Active).reverse().toArray(),
    [start, end],
  )
  const everything = useLiveQuery(() => db.transactions.count(), [])

  if (!inRange) return null
  const filtering = isFiltering(filter)
  const matched = filtering
    ? inRange.filter(matcher(filter, { category: (id) => refs.categoryById.get(id)?.title, account: (id) => refs.accountById.get(id)?.title, tag: (id) => refs.tagById.get(id)?.title }))
    : inRange
  const rows = matched.slice(0, limit)
  const changePeriod = (p: Period) => { setLimit(PAGE); onPeriod(p) }
  const changeFilter = (f: TxFilter) => { setLimit(PAGE); onFilter(f) }
  const bar = (
    <>
      <PeriodBar period={period} onChange={changePeriod} />
      <TransactionFilters refs={refs} filter={filter} onChange={changeFilter} />
      <div role="status">
        {filtering && matched.length > 0 && (
          <p className="matches">
            {matched.length} {matched.length === 1 ? 'match' : 'matches'}
            <button onClick={() => changeFilter(NO_FILTER)}>Clear</button>
          </p>
        )}
        {filtering && matched.length === 0 && (
          <div className="empty">
            <p>Nothing matches in {period.unit === 'all' ? 'any period' : periodLabel(period)}.</p>
            <div className="row center">
              {period.unit !== 'all' && <button className="primary" onClick={() => changePeriod({ unit: 'all', anchor: period.anchor })}>Search all time</button>}
              <button onClick={() => changeFilter(NO_FILTER)}>Clear search and filters</button>
            </div>
          </div>
        )}
      </div>
    </>
  )
  // One return shape while there is data, so the search field keeps focus as results come and go.
  if (rows.length === 0 && (everything ?? 0) === 0) {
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
      {!filtering && rows.length === 0 && <p className="empty">No transactions in this period.</p>}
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
          const tags = t.tag_ids.map((id) => refs.tagById.get(id)?.title).filter(Boolean)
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
                  {tags.length > 0 && <span className="meta">{tags.map((name) => `#${name}`).join(' ')}</span>}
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
      {matched.length > rows.length && <button onClick={() => setLimit(limit + PAGE)}>Load more</button>}
    </>
  )
}
