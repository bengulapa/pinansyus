import type { Account } from '../domain/schema'
import { sortAccounts, useBalances, type Refs } from './refs'

export function Accounts({ refs, onEdit, onAdd, onImport }: { refs: Refs; onEdit: (a: Account) => void; onAdd: () => void; onImport: () => void }) {
  const balances = useBalances()
  if (!balances) return null
  const sorted = sortAccounts(refs.accounts)

  if (sorted.length === 0) {
    return (
      <div className="empty">
        <p>No accounts yet.</p>
        <div className="row center">
          <button className="primary" onClick={onAdd}>Add your first account</button>
          <button onClick={onImport}>Import a backup</button>
        </div>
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
              <button className={`rowbtn ${a.include_in_totals ? '' : 'excluded'}`} onClick={() => onEdit(a)}>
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
