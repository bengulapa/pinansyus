import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { periodRange, type Period } from '../domain/period'
import { colorToCss } from '../domain/colors'
import { summarize } from '../domain/summary'
import { PeriodBar } from './PeriodBar'
import type { Refs } from './refs'

const TOP = 6

export function Overview({ refs, period, onPeriod }: { refs: Refs; period: Period; onPeriod: (p: Period) => void }) {
  const [start, end] = periodRange(period)
  const rows = useLiveQuery(
    () => db.transactions.where('date').between(Number.isFinite(start) ? start : -8.64e15, Number.isFinite(end) ? end : 8.64e15, true, false).toArray(),
    [start, end],
  )
  const summaries = rows ? summarize(rows, refs.accountById) : []

  return (
    <>
      <PeriodBar period={period} onChange={onPeriod} />
      {rows && summaries.length === 0 && <p className="empty">Nothing recorded in this period.</p>}
      {summaries.map((s) => {
        const net = s.income - s.expense
        const cats = [...s.expenseByCategory.entries()].sort((a, b) => b[1] - a[1])
        const shown = cats.slice(0, TOP)
        const rest = cats.slice(TOP).reduce((sum, [, v]) => sum + v, 0)
        return (
          <section className="card" key={s.currency} aria-label={`${s.currency} summary`}>
            <h2>{s.currency}</h2>
            <dl className="totals">
              <div><dt>Spent</dt><dd className="neg">{refs.money(s.expense, s.currency)}</dd></div>
              <div><dt>Earned</dt><dd className="pos">{refs.money(s.income, s.currency)}</dd></div>
              <div><dt>Net</dt><dd className={net < 0 ? 'neg' : 'pos'}>{refs.money(net, s.currency)}</dd></div>
            </dl>
            {shown.length > 0 && (
              <ul className="bars">
                {shown.map(([id, amount]) => {
                  const cat = id ? refs.categoryById.get(id) : undefined
                  return (
                    <li key={id ?? 'none'}>
                      <span className="barhead">
                        <span><i className="dot" style={{ background: colorToCss(cat?.color ?? 0) }} />{cat?.title ?? 'Uncategorized'}</span>
                        <span>{refs.money(amount, s.currency)}</span>
                      </span>
                      <span className="bar"><span style={{ width: `${Math.max(2, (amount / s.expense) * 100)}%`, background: colorToCss(cat?.color ?? 0) }} /></span>
                    </li>
                  )
                })}
                {rest > 0 && (
                  <li><span className="barhead"><span>Other</span><span>{refs.money(rest, s.currency)}</span></span></li>
                )}
              </ul>
            )}
          </section>
        )
      })}
    </>
  )
}
