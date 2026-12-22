import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { computeBalances } from '../domain/balances'
import type { Account } from '../domain/schema'
import type { Refs } from './refs'

export function Accounts({ refs, onEdit }: { refs: Refs; onEdit: (a: Account) => void }) {
  const transactions = useLiveQuery(() => db.transactions.toArray(), [])
  const balances = transactions ? computeBalances(transactions) : new Map<string, number>()
  const sorted = [...refs.accounts].sort((a, b) => a.title.localeCompare(b.title))

  if (sorted.length === 0) return <p>No accounts yet. Import a backup in the Backup tab.</p>
  return (
    <ul className="list">
      {sorted.map((a) => (
        <li key={a.id} onClick={() => onEdit(a)}>
          <span>{a.title}</span>
          <span>{refs.money(balances.get(a.id) ?? 0, a.currency_code)}</span>
        </li>
      ))}
    </ul>
  )
}
