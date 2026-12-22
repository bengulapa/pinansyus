import { useEffect } from 'react'
import { evaluate, hasOperator, keypadKey, press } from '../domain/calc'

const KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '.', '0', '⌫', '+']

// On-screen calculator for the amount field. Pressing "=" resolves the expression; Done resolves and closes.
export function Keypad({ value, onChange, onDone }: { value: string; onChange: (v: string) => void; onDone: () => void }) {
  const canEquals = hasOperator(value) && evaluate(value) !== null

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || target.matches('input, select, textarea')) return
      if (e.key === 'Enter') {
        // Other focused buttons keep their own Enter behavior.
        if (target.matches('button:not(.amount), summary')) return
        e.preventDefault()
        onDone()
        return
      }
      const key = keypadKey(e.key)
      if (!key) return
      e.preventDefault()
      onChange(press(value, key))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [value, onChange, onDone])

  return (
    <div className="keypad" role="group" aria-label="Calculator">
      {KEYS.map((k) => (
        <button
          key={k}
          className={'+−×÷'.includes(k) ? 'op' : ''}
          aria-label={k === '⌫' ? 'Delete' : k === '÷' ? 'Divide' : k === '×' ? 'Multiply' : k === '−' ? 'Subtract' : k === '+' ? 'Add' : k}
          onClick={() => onChange(press(value, k))}
        >
          {k}
        </button>
      ))}
      <button className="op" disabled={!canEquals} onClick={() => onChange(press(value, '='))} aria-label="Calculate">=</button>
      <button className="primary done" onClick={onDone}>Done</button>
    </div>
  )
}
