import { evaluate, hasOperator, press } from '../domain/calc'

const KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '.', '0', '⌫', '+']

// On-screen calculator for the amount field. Pressing "=" resolves the expression; Done resolves and closes.
export function Keypad({ value, onChange, onDone }: { value: string; onChange: (v: string) => void; onDone: () => void }) {
  const canEquals = hasOperator(value) && evaluate(value) !== null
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
