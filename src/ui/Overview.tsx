import { useState, type CSSProperties } from 'react'
import { useBackLayer } from './useBackLayer'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { colorToCss } from '../domain/colors'
import { periodRange, periodLabel, shiftPeriod, type Period } from '../domain/period'
import { expenseTrend, monthlyTotals, previousRange, summarize, type CurrencySummary } from '../domain/summary'
import { Donut, TrendChart } from './Charts'
import { PeriodBar } from './PeriodBar'
import { ChevronIcon } from './Icons'
import { sortAccounts, useBalances, type Refs } from './refs'

const ACCOUNT_PREVIEW = 8
const NOTES_PER_CATEGORY = 3
const MONTHS = 6
const MIN = -8.64e15
const MAX = 8.64e15

const monthsBefore = (anchor: number, now: number) => {
  const a = new Date(anchor)
  const n = new Date(now)
  return (n.getFullYear() - a.getFullYear()) * 12 + n.getMonth() - a.getMonth()
}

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
  // The month list stays put while you pick from it, and only moves for months older than it shows.
  const now = Date.now()
  const age = monthsBefore(period.anchor, now)
  const listEnd = age >= 0 && age < MONTHS ? now : period.anchor
  // One month more than the list shows, so its oldest month still has something to compare with.
  const [historyStart] = periodRange(shiftPeriod({ unit: 'month', anchor: listEnd }, -MONTHS))
  const [, historyEnd] = periodRange({ unit: 'month', anchor: listEnd })
  const history = useLiveQuery(
    () => db.transactions.where('date').between(Number.isFinite(historyStart) ? historyStart : MIN, Number.isFinite(historyEnd) ? historyEnd : MAX, true, false).toArray(),
    [historyStart, historyEnd],
  )
  const balances = useBalances()
  if (!history || !balances) return null

  const rows = history.filter((t) => t.date >= start && t.date < end)
  const summaries = summarize(rows, refs.accountById)
  const active = summaries.find((s) => s.currency === picked) ?? summaries.find((s) => s.currency === refs.defaultCurrency) ?? summaries[0]
  const currency = active?.currency ?? refs.defaultCurrency ?? refs.accounts[0]?.currency_code ?? ''

  const hero = (onClick?: () => void) => (
    <Hero refs={refs} active={active} currency={currency} summaries={summaries} onPick={setPicked} onClick={onClick} />
  )

  if (view === 'report') {
    const cats = active ? [...active.expenseByCategory.entries()].sort((a, b) => b[1] - a[1]) : []
    const before = previousRange(period.anchor, now)
    const previous = summarize(history.filter((t) => t.date >= before.start && t.date < before.end), refs.accountById).find((s) => s.currency === currency)
    const prevDate = new Date(before.start)
    const prevName = before.throughDay
      ? `${prevDate.toLocaleDateString(undefined, { month: 'short' })} 1${before.throughDay > 1 ? `–${before.throughDay}` : ''}`
      : prevDate.toLocaleDateString(undefined, { month: 'long' })
    const change = (current: number, earlier: number) => {
      if (current === earlier) return <span className="delta">Same as {prevName}</span>
      if (earlier === 0) return <span className="delta">Nothing in {prevName}</span>
      const up = current > earlier
      return (
        <span className={`delta ${up ? 'neg' : 'pos'}`}>
          {refs.money(Math.abs(current - earlier), currency)} {up ? 'more' : 'less'} than {prevName}
        </span>
      )
    }
    const stopped = [...(previous?.expenseByCategory ?? [])].filter(([id]) => !active?.expenseByCategory.has(id)).sort((a, b) => b[1] - a[1])
    return (
      <>
        <button className="back" onClick={() => setView('home')}><ChevronIcon direction="left" size={18} /> Overview</button>
        <PeriodBar period={period} onChange={onPeriod} hideUnits />
        {hero()}
        {(active?.expense || previous?.expense) ? <p className="compare">Total: {change(active?.expense ?? 0, previous?.expense ?? 0)}</p> : null}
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
                  {change(amount, previous?.expenseByCategory.get(id) ?? 0)}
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
        {stopped.length > 0 && (
          <>
            <h2>Spent in {prevName}, not in {periodLabel(period)}</h2>
            <ul className="plain">
              {stopped.map(([id, amount]) => (
                <li key={id ?? 'none'}>
                  <span>{(id && refs.categoryById.get(id)?.title) || 'Uncategorized'}</span>
                  <span>{refs.money(amount, currency)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    )
  }

  const accounts = sortAccounts(refs.accounts)
  const shown = accounts.slice(0, ACCOUNT_PREVIEW)
  const totals = new Map<string, number>()
  for (const a of accounts) if (a.include_in_totals) totals.set(a.currency_code, (totals.get(a.currency_code) ?? 0) + (balances.get(a.id) ?? 0))
  const monthly = period.unit === 'year' || period.unit === 'all'
  const trend = expenseTrend(rows, refs.accountById, currency, start, end, monthly)
  const months = monthlyTotals(history, refs.accountById, currency, listEnd, MONTHS).reverse()
  const peak = Math.max(...months.map((m) => m.expense), 1)
  const hasHistory = months.some((m) => (m.expense || m.income) && (m.anchor < start || m.anchor >= end))
  const monthName = (anchor: number) => {
    const d = new Date(anchor)
    return d.toLocaleDateString(undefined, { month: 'short', ...(d.getFullYear() === new Date(now).getFullYear() ? {} : { year: '2-digit' }) })
  }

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
                <li key={a.id} className={a.include_in_totals ? '' : 'excluded'}>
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
      {hasHistory && (
        <section className="card">
          <h2>Month by month</h2>
          <ul className="months">
            {months.map((m) => {
              const picked = m.anchor >= start && m.anchor < end
              return (
                <li key={m.anchor}>
                  <button aria-current={picked ? 'true' : undefined} onClick={() => onPeriod({ unit: 'month', anchor: m.anchor })}>
                    <span>{monthName(m.anchor)}</span>
                    <span className="mbar" aria-hidden="true"><span style={{ width: `${(m.expense / peak) * 100}%` }} /></span>
                    <span className="mamt">
                      {refs.money(m.expense, currency)}
                      {m.income > 0 && <small>Earned {refs.money(m.income, currency)}</small>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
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
        <span className="herototal" style={{ '--chars': refs.money(active?.expense ?? 0, currency).length } as CSSProperties}>{refs.money(active?.expense ?? 0, currency)}</span>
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
