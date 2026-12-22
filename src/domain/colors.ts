// Android ARGB ints, as stored by Financius.
export const CATEGORY_COLORS = [
  -10053376, -13399809, -3256254, -293599, -10593113, -12627531,
  -6543440, -43230, -16537100, -14312668, -16121, -7617718,
]

// Same order as CATEGORY_COLORS.
const COLOR_NAMES = [
  'Olive green', 'Blue', 'Brick red', 'Orange', 'Slate violet', 'Indigo',
  'Purple', 'Deep orange', 'Sky blue', 'Green', 'Amber', 'Light green',
]

export const colorName = (argb: number) => COLOR_NAMES[CATEGORY_COLORS.indexOf(argb)] ?? 'Custom color'

const NEUTRAL = '#8a948d'

export function colorToCss(argb: number): string {
  if (!argb) return NEUTRAL
  return `#${((argb >>> 0) & 0xffffff).toString(16).padStart(6, '0')}`
}
