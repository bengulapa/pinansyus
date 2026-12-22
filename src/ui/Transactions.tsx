import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { ModelState, TransactionState, TransactionType, type Transaction } from '../domain/schema'
import type { Refs } from './refs'

const PAGE = 100

function dayLabel(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

export function Transactions({ refs, onEdit }: { refs: Refs; onEdit: (t: Transaction) => void }) {
  const [limit, setLimit] = useState(PAGE)
  const total = useLiveQuery(() => db.transactions.filter((t) => t.model_state === ModelState.Active).count(), [])
  const rows = useLiveQuery(
    async () => (await db.transactions.orderBy('date').reverse().filter((t) => t.model_state === ModelState.Active).limit(limit).toArray()),
    [limit],
  )

  if (!rows) return null
  if (rows.length === 0) return <p>No transactions yet. Tap + to add one.</p>

  let lastDay = ''
  return (
    <>
      <ul className="list tx">
        {rows.map((t) => {
          const day = dayLabel(t.date)
          const header = day !== lastDay ? <li className="day">{day}</li> : null
          lastDay = day
          const from = t.account_from_id ? refs.accountById.get(t.account_from_id) : undefined
          const to = t.account_to_id ? refs.accountById.get(t.account_to_id) : undefined
          const cat = t.category_id ? refs.categoryById.get(t.category_id) : undefined
          const isTransfer = t.transaction_type === TransactionType.Transfer
          const sign = t.transaction_type === TransactionType.Expense ? -1 : t.transaction_type === TransactionType.Income ? 1 : 0
          const code = (t.transaction_type === TransactionType.Income ? to : from ?? to)?.currency_code ?? ''
          return (
            <li key={t.id} className="item" onClick={() => onEdit(t)}>
              {header}
              <div className="line">
                <div>
                  <div>{t.note || cat?.title || (isTransfer ? 'Transfer' : 'Uncategorized')}</div>
                  <small>
                    {isTransfer ? `${from?.title ?? '?'} → ${to?.title ?? '?'}` : `${cat?.title ?? 'Uncategorized'} · ${(from ?? to)?.title ?? ''}`}
                    {t.transaction_state === TransactionState.Pending && ' · pending'}
                    {!t.include_in_reports && ' · hidden from reports'}
                  </small>
                </div>
                <span className={sign < 0 ? 'neg' : sign > 0 ? 'pos' : ''}>{refs.money(t.amount * (sign || 1), code)}</span>
              </div>
            </li>
          )
        })}
      </ul>
      {(total ?? 0) > rows.length && <button onClick={() => setLimit(limit + PAGE)}>Load more</button>}
    </>
  )
}
