import { PERIOD_UNITS, isCurrentPeriod, periodLabel, shiftPeriod, type Period } from '../domain/period'
import { ChevronIcon } from './Icons'

export function PeriodBar({ period, onChange, hideUnits }: { period: Period; onChange: (p: Period) => void; hideUnits?: boolean }) {
  const all = period.unit === 'all'
  return (
    <div className="periodbar">
      {!hideUnits && <div className="seg" role="group" aria-label="Period">
        {PERIOD_UNITS.map((u) => (
          <button key={u} aria-pressed={period.unit === u} className={period.unit === u ? 'on' : ''} onClick={() => onChange({ unit: u, anchor: period.unit === 'all' ? Date.now() : period.anchor })}>
            {u[0].toUpperCase() + u.slice(1)}
          </button>
        ))}
      </div>}
      <div className="pnav">
        <button aria-label="Previous period" disabled={all} onClick={() => onChange(shiftPeriod(period, -1))}><ChevronIcon direction="left" /></button>
        <button className="plabel" disabled={all || isCurrentPeriod(period)} onClick={() => onChange({ unit: period.unit, anchor: Date.now() })} aria-label={`${periodLabel(period)}. Jump to current period`}>
          {periodLabel(period)}
        </button>
        <button aria-label="Next period" disabled={all} onClick={() => onChange(shiftPeriod(period, 1))}><ChevronIcon direction="right" /></button>
      </div>
    </div>
  )
}
