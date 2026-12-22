import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { computeBalances } from '../domain/balances'
import type { Account } from '../domain/schema'
import type { Refs } from './refs'

export function Accounts({ refs, onEdit, onAdd }: { refs: Refs; onEdit: (a: Account) => void; onAdd: () => void }) {
  const transactions = useLiveQuery(() => db.transactions.toArray(), [])
  if (!transactions) return null
  const balances = computeBalances(transactions)
  const sorted = [...refs.accounts].sort((a, b) => a.title.localeCompare(b.title))

  if (sorted.length === 0) {
    return (
      <div className="empty">
        <p>No accounts yet.</p>
        <div className="row center">
          <button className="primary" onClick={onAdd}>Add your first account</button>
        </div>
        <p>Or restore a backup from the Backup tab.</p>
      </div>
    )
  }

  const totals = new Map<string, number>()
  for (const a of sorted) {
    if (a.include_in_totals) totals.set(a.currency_code, (totals.get(a.currency_code) ?? 0) + (balances.get(a.id) ?? 0))
  }

  return (
    <>
      <section className="totals" aria-label="Totals by currency">
        {[...totals].sort(([x], [y]) => x.localeCompare(y)).map(([code, sum]) => (
          <div key={code} className="total">
            <span className="muted">{code}</span>
            <span className={`amt ${sum < 0 ? 'neg' : ''}`}>{refs.money(sum, code)}</span>
          </div>
        ))}
      </section>
      <ul className="list">
        {sorted.map((a) => {
          const balance = balances.get(a.id) ?? 0
          return (
            <li key={a.id}>
              <button className="rowbtn" onClick={() => onEdit(a)}>
                <span>
                  {a.title}
                  {!a.include_in_totals && <span className="badge hidden">Not in totals</span>}
                </span>
                <span className={`amt ${balance < 0 ? 'neg' : ''}`}>{refs.money(balance, a.currency_code)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
