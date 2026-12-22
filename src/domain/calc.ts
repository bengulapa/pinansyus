// Tiny calculator for the amount keypad: + − × ÷ with normal precedence, no eval.

const OPS = new Set(['+', '-', '*', '/'])

export const normalizeOps = (s: string) => s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')

// Returns null for an empty or incomplete expression (e.g. a trailing operator) or a division by zero.
export function evaluate(expression: string): number | null {
  const tokens: (number | string)[] = []
  let num = ''
  for (const ch of normalizeOps(expression).replace(/\s/g, '')) {
    if (/[0-9.]/.test(ch)) num += ch
    else if (OPS.has(ch)) {
      if (num === '' && tokens.length === 0 && ch === '-') {
        num = '-'
        continue
      }
      if (num === '' || num === '-' || num === '.') return null
      tokens.push(Number(num), ch)
      num = ''
    } else return null
  }
  if (num === '' || num === '-' || num === '.') return null
  tokens.push(Number(num))
  if (tokens.some((t) => typeof t === 'number' && !Number.isFinite(t))) return null

  // First pass: * and /, second pass: + and -.
  const flat: (number | string)[] = [tokens[0]]
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i] as string
    const rhs = tokens[i + 1] as number
    if (op === '*' || op === '/') {
      const lhs = flat.pop() as number
      if (op === '/' && rhs === 0) return null
      flat.push(op === '*' ? lhs * rhs : lhs / rhs)
    } else flat.push(op, rhs)
  }
  let total = flat[0] as number
  for (let i = 1; i < flat.length; i += 2) total = flat[i] === '+' ? total + (flat[i + 1] as number) : total - (flat[i + 1] as number)
  return Math.round(total * 100) / 100
}

export const hasOperator = (expression: string) => /[0-9.][+\-−×÷*/]/.test(expression)

const KEYBOARD: Record<string, string> = { '+': '+', '-': '−', '*': '×', x: '×', '/': '÷', '.': '.', ',': '.', Backspace: '⌫', '=': '=' }

// Maps a physical keyboard key to the keypad key it stands for.
export const keypadKey = (key: string): string | null => (/^[0-9]$/.test(key) ? key : (KEYBOARD[key] ?? null))

// Applies one keypad press to the expression.
export function press(expression: string, key: string): string {
  if (key === '⌫') return expression.slice(0, -1)
  if (key === 'C') return ''
  if (key === '=') {
    const v = evaluate(expression)
    return v === null ? expression : String(v)
  }
  if ('+−×÷'.includes(key)) {
    if (expression === '') return key === '−' ? '−' : ''
    const last = expression.slice(-1)
    if ('+−×÷'.includes(last)) return expression.length === 1 ? expression : expression.slice(0, -1) + key
    return expression + key
  }
  if (key === '.') {
    const current = expression.split(/[+−×÷]/).pop() ?? ''
    return current.includes('.') ? expression : expression + (current === '' ? '0.' : '.')
  }
  return expression + key
}
