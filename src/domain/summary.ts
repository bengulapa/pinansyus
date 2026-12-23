import { periodRange, shiftPeriod } from './period'
import { ModelState, TransactionState, TransactionType, type Account, type Transaction } from './schema'

export interface CurrencySummary {
  currency: string
  expense: number
  income: number
  // category id (null = uncategorised) -> total, expenses only
  expenseByCategory: Map<string | null, number>
  // category id -> note -> total, expenses only (blank notes skipped)
  notesByCategory: Map<string | null, Map<string, number>>
}

// Transfers are excluded; only active, confirmed, in-reports transactions count.
// Each amount is attributed to the currency of the account it moved in/out of.
export function summarize(transactions: Transaction[], accountById: Map<string, Account>): CurrencySummary[] {
  const out = new Map<string, CurrencySummary>()
  const get = (currency: string) => {
    let s = out.get(currency)
    if (!s) out.set(currency, (s = { currency, expense: 0, income: 0, expenseByCategory: new Map(), notesByCategory: new Map() }))
    return s
  }
  for (const t of transactions) {
    if (t.model_state !== ModelState.Active || t.transaction_state !== TransactionState.Confirmed || !t.include_in_reports) continue
    if (t.transaction_type === TransactionType.Expense) {
      const acc = t.account_from_id ? accountById.get(t.account_from_id) : undefined
      if (!acc) continue
      const s = get(acc.currency_code)
      s.expense += t.amount
      const key = t.category_id ?? null
      s.expenseByCategory.set(key, (s.expenseByCategory.get(key) ?? 0) + t.amount)
      const note = t.note?.trim()
      if (note) {
        const notes = s.notesByCategory.get(key) ?? new Map<string, number>()
        notes.set(note, (notes.get(note) ?? 0) + t.amount)
        s.notesByCategory.set(key, notes)
      }
    } else if (t.transaction_type === TransactionType.Income) {
      const acc = t.account_to_id ? accountById.get(t.account_to_id) : undefined
      if (acc) get(acc.currency_code).income += t.amount
    }
  }
  return [...out.values()].sort((a, b) => b.expense + b.income - (a.expense + a.income))
}

export interface MonthTotal {
  anchor: number
  expense: number
  income: number
}

// Totals for one currency over the `count` months ending with the month of `end`, oldest first.
export function monthlyTotals(
  transactions: Transaction[],
  accountById: Map<string, Account>,
  currency: string,
  end: number,
  count: number,
): MonthTotal[] {
  return Array.from({ length: count }, (_, i) => {
    const { anchor } = shiftPeriod({ unit: 'month', anchor: end }, i - count + 1)
    const [from, to] = periodRange({ unit: 'month', anchor })
    const s = summarize(transactions.filter((t) => t.date >= from && t.date < to), accountById).find((x) => x.currency === currency)
    return { anchor, expense: s?.expense ?? 0, income: s?.income ?? 0 }
  })
}

// What to compare the month of `anchor` with: the month before, cut off at today's day number
// while the selected month is still running so a part month is not measured against a whole one.
export function previousRange(anchor: number, now = Date.now()): { start: number; end: number; throughDay: number | null } {
  const a = new Date(anchor)
  const n = new Date(now)
  const [y, m] = [a.getFullYear(), a.getMonth()]
  const start = new Date(y, m - 1, 1).getTime()
  const running = n.getFullYear() === y && n.getMonth() === m
  if (running && n.getDate() < new Date(y, m, 0).getDate()) {
    return { start, end: new Date(y, m - 1, n.getDate() + 1).getTime(), throughDay: n.getDate() }
  }
  return { start, end: new Date(y, m, 1).getTime(), throughDay: null }
}

export interface TrendPoint {
  label: string
  value: number
}

// Expense totals for one currency: daily buckets for week/month periods, monthly otherwise.
export function expenseTrend(
  transactions: Transaction[],
  accountById: Map<string, Account>,
  currency: string,
  start: number,
  end: number,
  monthly: boolean,
): TrendPoint[] {
  const amounts: { date: number; amount: number }[] = []
  for (const t of transactions) {
    if (t.model_state !== ModelState.Active || t.transaction_state !== TransactionState.Confirmed || !t.include_in_reports) continue
    if (t.transaction_type !== TransactionType.Expense) continue
    const acc = t.account_from_id ? accountById.get(t.account_from_id) : undefined
    if (acc?.currency_code === currency) amounts.push({ date: t.date, amount: t.amount })
  }
  if (amounts.length === 0 && !(Number.isFinite(start) && Number.isFinite(end))) return []
  const lo = Number.isFinite(start) ? start : Math.min(...amounts.map((a) => a.date))
  const hi = Number.isFinite(end) ? end : Math.max(...amounts.map((a) => a.date)) + 1
  const points: TrendPoint[] = []
  const index = new Map<string, number>()
  const key = (d: Date) => (monthly ? `${d.getFullYear()}-${d.getMonth()}` : `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`)
  const cur = new Date(lo)
  const step = monthly ? new Date(cur.getFullYear(), cur.getMonth(), 1) : new Date(cur.getFullYear(), cur.getMonth(), cur.getDate())
  while (step.getTime() < hi) {
    index.set(key(step), points.length)
    points.push({ label: String(monthly ? step.getMonth() + 1 : step.getDate()), value: 0 })
    if (monthly) step.setMonth(step.getMonth() + 1)
    else step.setDate(step.getDate() + 1)
  }
  for (const a of amounts) {
    if (a.date < lo || a.date >= hi) continue
    const i = index.get(key(new Date(a.date)))
    if (i !== undefined) points[i].value += a.amount
  }
  return points
}