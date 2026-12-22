export type PeriodUnit = 'week' | 'month' | 'year' | 'all'
export interface Period {
  unit: PeriodUnit
  anchor: number
}

export const PERIOD_UNITS: PeriodUnit[] = ['week', 'month', 'year', 'all']

// Weeks start on Monday.
export function periodRange({ unit, anchor }: Period): [number, number] {
  const d = new Date(anchor)
  if (unit === 'all') return [-Infinity, Infinity]
  if (unit === 'year') return [new Date(d.getFullYear(), 0, 1).getTime(), new Date(d.getFullYear() + 1, 0, 1).getTime()]
  if (unit === 'month') return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime()]
  const offset = (d.getDay() + 6) % 7
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset)
  return [start.getTime(), new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7).getTime()]
}

export function shiftPeriod(p: Period, n: number): Period {
  const d = new Date(p.anchor)
  if (p.unit === 'week') d.setDate(d.getDate() + 7 * n)
  else if (p.unit === 'month') d.setMonth(d.getMonth() + n, 1)
  else if (p.unit === 'year') d.setFullYear(d.getFullYear() + n, 0, 1)
  return { unit: p.unit, anchor: d.getTime() }
}

export function isCurrentPeriod(p: Period, now = Date.now()): boolean {
  if (p.unit === 'all') return true
  const [s, e] = periodRange(p)
  return now >= s && now < e
}

export function periodLabel(p: Period): string {
  if (p.unit === 'all') return 'All time'
  const [s, e] = periodRange(p)
  const start = new Date(s)
  if (p.unit === 'year') return String(start.getFullYear())
  if (p.unit === 'month') return start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const end = new Date(e - 1)
  const f = (x: Date, year: boolean) => x.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}) })
  return `${f(start, false)} – ${f(end, true)}`
}
