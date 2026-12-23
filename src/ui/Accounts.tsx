import { isDebt, netWorth } from '../domain/networth'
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

  const debts = sorted.filter((a) => isDebt(a, balances.get(a.id) ?? 0))
  const assets = sorted.filter((a) => !debts.includes(a))

  const list = (accounts: Account[]) => (
    <ul className="list">
      {accounts.map((a) => {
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
  )

  return (
    <>
      {netWorth(sorted, balances).map((n) => (
        <section key={n.currency} className="card networth">
          <h2>Net worth <span className="muted">{n.currency}</span></h2>
          <p className={`networth-total ${n.net < 0 ? 'neg' : ''}`}>{refs.money(n.net, n.currency)}</p>
          <ul className="plain">
            <li><span>Assets</span><span>{refs.money(n.assets, n.currency)}</span></li>
            <li><span>Debts</span><span className={n.debts > 0 ? 'neg' : ''}>{refs.money(n.debts, n.currency)}</span></li>
          </ul>
        </section>
      ))}
      {debts.length === 0 ? list(assets) : (
        <>
          {assets.length > 0 && <><h2>Assets</h2>{list(assets)}</>}
          <h2>Debts</h2>
          {list(debts)}
        </>
      )}
    </>
  )
}
