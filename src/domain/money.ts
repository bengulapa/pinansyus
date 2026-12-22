// Amounts are integers scaled by 100 regardless of currency.
// decimal_count only controls how many decimals are displayed.

export interface MoneyFormat {
  symbol: string
  symbol_position: number
  decimal_separator: string
  group_separator: string
  decimal_count: number
}

export function formatAmount(amount: number, fmt: MoneyFormat): string {
  const negative = amount < 0
  const value = Math.abs(amount) / 100
  const [intPart, decPart] = value.toFixed(fmt.decimal_count).split('.')
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, fmt.group_separator)
  const num = decPart ? `${grouped}${fmt.decimal_separator}${decPart}` : grouped
  // symbol_position: 0 = close before, 1 = far before, 2 = close after, 3 = far after
  const pos = fmt.symbol_position
  const text =
    pos <= 1
      ? `${fmt.symbol}${pos === 1 ? ' ' : ''}${num}`
      : `${num}${pos === 3 ? ' ' : ''}${fmt.symbol}`
  return negative ? `-${text}` : text
}

export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/[^0-9.]/g, '')
  if (!cleaned || cleaned === '.') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? Math.round(n * 100) : null
}
