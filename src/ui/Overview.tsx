import { useState } from 'react'
import { useBackLayer } from './useBackLayer'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { colorToCss } from '../domain/colors'
import { periodRange, periodLabel, type Period } from '../domain/period'
import { expenseTrend, summarize, type CurrencySummary } from '../domain/summary'
import { Donut, TrendChart } from './Charts'
import { PeriodBar } from './PeriodBar'
import { ChevronIcon } from './Icons'
import { useBalances, type Refs } from './refs'

const ACCOUNT_PREVIEW = 8
const NOTES_PER_CATEGORY = 3
const MIN = -8.64e15
const MAX = 8.64e15

interface Props {
  refs: Refs
  period: Period
  onPeriod: (p: Period) => void
  onOpenAccounts: () => void
}

export function Overview({ refs, period: shared, onPeriod, onOpenAccounts }: Props) {
  const period: Period = shared.unit === 'month' ? shared : { unit: 'month', anchor: shared.anchor }
  const [view, setView] = useState<'home' | 'report'>('home')
  const [picked, setPicked] = useState<string | null>(null)
  useBackLayer(view === 'report', () => setView('home'))
  const [start, end] = periodRange(period)
  const rows = useLiveQuery(
    () => db.transactions.where('date').between(Number.isFinite(start) ? start : MIN, Number.isFinite(end) ? end : MAX, true, false).toArray(),
    [start, end],
  )
  const balances = useBalances()
  if (!rows || !balances) return null

  const summaries = summarize(rows, refs.accountById)
  const active = summaries.find((s) => s.currency === picked) ?? summaries.find((s) => s.currency === refs.defaultCurrency) ?? summaries[0]
  const currency = active?.currency ?? refs.defaultCurrency ?? refs.accounts[0]?.currency_code ?? ''

  const hero = (onClick?: () => void) => (
    <Hero refs={refs} active={active} currency={currency} summaries={summaries} onPick={setPicked} onClick={onClick} />
  )

  if (view === 'report') {
    const cats = active ? [...active.expenseByCategory.entries()].sort((a, b) => b[1] - a[1]) : []
    return (
      <>
        <button className="back" onClick={() => setView('home')}><ChevronIcon direction="left" size={18} /> Overview</button>
        <PeriodBar period={period} onChange={onPeriod} hideUnits />
        {hero()}
        {cats.length === 0 && <p className="empty">No expenses in this period.</p>}
        <ul className="catreport">
          {cats.map(([id, amount]) => {
            const cat = id ? refs.categoryById.get(id) : undefined
            const notes = [...(active.notesByCategory.get(id) ?? [])].sort((a, b) => b[1] - a[1]).slice(0, NOTES_PER_CATEGORY)
            return (
              <li key={id ?? 'none'}>
                <span className="pct" style={{ background: colorToCss(cat?.color ?? 0) }} aria-hidden="true">
                  {Math.round((amount / active.expense) * 100)}%
                </span>
                <span className="catbody">
                  <span className="cathead">
                    <strong>{cat?.title ?? 'Uncategorized'}</strong>
                    <strong>{refs.money(amount, currency)}</strong>
                  </span>
                  {notes.map(([note, v]) => (
                    <span className="cathead sub" key={note}>
                      <span>{note}</span>
                      <span>{refs.money(v, currency)}</span>
                    </span>
                  ))}
                </span>
              </li>
            )
          })}
        </ul>
      </>
    )
  }

  const accounts = [...refs.accounts].sort((a, b) => a.title.localeCompare(b.title))
  const shown = accounts.slice(0, ACCOUNT_PREVIEW)
  const totals = new Map<string, number>()
  for (const a of accounts) if (a.include_in_totals) totals.set(a.currency_code, (totals.get(a.currency_code) ?? 0) + (balances.get(a.id) ?? 0))
  const monthly = period.unit === 'year' || period.unit === 'all'
  const trend = expenseTrend(rows, refs.accountById, currency, start, end, monthly)

  return (
    <>
      <PeriodBar period={period} onChange={onPeriod} hideUnits />
      {hero(() => setView('report'))}
      {accounts.length > 0 && (
        <section className="card linkcard">
          <h2>
            <button className="cardlink" onClick={onOpenAccounts}>Accounts <ChevronIcon direction="right" size={18} /></button>
          </h2>
          <ul className="plain">
            {shown.map((a) => {
              const b = balances.get(a.id) ?? 0
              return (
                <li key={a.id}>
                  <span>{a.title}</span>
                  <span className={b < 0 ? 'neg' : ''}>{refs.money(b, a.currency_code)}</span>
                </li>
              )
            })}
          </ul>
          {accounts.length > shown.length && <p className="more">+ {accounts.length - shown.length} more {accounts.length - shown.length === 1 ? 'account' : 'accounts'}</p>}
          {[...totals].sort(([x], [y]) => x.localeCompare(y)).map(([code, sum]) => (
            <p className="balance" key={code}>
              <span>{code} total</span>
              <span className={sum < 0 ? 'neg' : ''}>{refs.money(sum, code)}</span>
            </p>
          ))}
        </section>
      )}
      {trend.length > 1 && (
        <section className="card">
          <h2>Spending trend</h2>
          <TrendChart points={trend} label={`Spending in ${currency}, ${periodLabel(period)}`} />
        </section>
      )}
    </>
  )
}

function Hero({
  refs,
  active,
  currency,
  summaries,
  onPick,
  onClick,
}: {
  refs: Refs
  active: CurrencySummary | undefined
  currency: string
  summaries: CurrencySummary[]
  onPick: (c: string) => void
  onClick?: () => void
}) {
  const slices = active
    ? [...active.expenseByCategory.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([id, value]) => ({ value, color: colorToCss((id && refs.categoryById.get(id)?.color) || 0) }))
    : []
  const body = (
    <>
      <Donut slices={slices} />
      <span className="herotext">
        <span className="herolabel">Spent</span>
        <span className="herototal">{refs.money(active?.expense ?? 0, currency)}</span>
        {active && active.income > 0 && <span className="herolabel">Earned {refs.money(active.income, currency)}</span>}
      </span>
    </>
  )
  return (
    <section className="hero" aria-label="Spending summary">
      {onClick ? (
        <button className="herobtn" onClick={onClick} aria-label={`Spent ${refs.money(active?.expense ?? 0, currency)}. Open spending by category`}>{body}</button>
      ) : (
        <div className="herobtn static">{body}</div>
      )}
      {summaries.length > 1 && (
        <div className="chips" role="group" aria-label="Currency">
          {summaries.map((s) => (
            <button key={s.currency} aria-pressed={s.currency === currency} onClick={() => onPick(s.currency)}>{s.currency}</button>
          ))}
        </div>
      )}
    </section>
  )
}
