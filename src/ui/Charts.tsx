import type { TrendPoint } from '../domain/summary'

export interface Slice {
  value: number
  color: string
}

export function Donut({ slices, size = 112 }: { slices: Slice[]; size?: number }) {
  const total = slices.reduce((s, x) => s + x.value, 0)
  const r = 40
  const circ = 2 * Math.PI * r
  let offset = 0
  return (
    <svg className="donut" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="14" />
      {total > 0 &&
        slices.map((s, i) => {
          const len = (s.value / total) * circ
          const el = (
            <circle
              key={i}
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="14"
              strokeDasharray={`${Math.max(len - 0.6, 0.1)} ${circ}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 50 50)"
            />
          )
          offset += len
          return el
        })}
    </svg>
  )
}

export function TrendChart({ points, label }: { points: TrendPoint[]; label: string }) {
  const W = 320
  const H = 120
  const pad = 6
  const max = Math.max(...points.map((p) => p.value), 1)
  const x = (i: number) => pad + (points.length === 1 ? (W - 2 * pad) / 2 : (i / (points.length - 1)) * (W - 2 * pad))
  const y = (v: number) => H - pad - (v / max) * (H - 2 * pad)
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ')
  const every = Math.max(1, Math.ceil(points.length / 10))
  return (
    <figure className="trend">
      <svg viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label={label}>
        <line x1={pad} x2={W - pad} y1={H - pad} y2={H - pad} className="axis" />
        <path d={path} className="trendline" fill="none" />
        {points.map((p, i) =>
          i % every === 0 ? (
            <text key={i} x={x(i)} y={H + 12} textAnchor="middle" className="tick">{p.label}</text>
          ) : null,
        )}
      </svg>
    </figure>
  )
}
