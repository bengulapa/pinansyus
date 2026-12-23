export const MODES = [
  { id: 'system', name: 'Same as phone' },
  { id: 'light', name: 'Light' },
  { id: 'dark', name: 'Dark' },
] as const

// To add a colour: add an entry here and its light and dark [data-color='<id>'] blocks in index.css.
// The first is the default.
export const COLORS = [
  { id: 'ube', name: 'Ube' },
  { id: 'green', name: 'Green' },
] as const

export type ModeId = (typeof MODES)[number]['id']
export type ColorId = (typeof COLORS)[number]['id']

const MODE_KEY = 'theme'
const COLOR_KEY = 'color'

export const toModeId = (value: string | null): ModeId => MODES.find((m) => m.id === value)?.id ?? 'system'
export const toColorId = (value: string | null): ColorId => COLORS.find((c) => c.id === value)?.id ?? COLORS[0].id

export const resolveMode = (id: ModeId, prefersDark: boolean) => (id === 'system' ? (prefersDark ? 'dark' : 'light') : id)

// Preferences of this device, so they live outside the database and backups.
export const getMode = () => toModeId(localStorage.getItem(MODE_KEY))
export const getColor = () => toColorId(localStorage.getItem(COLOR_KEY))

const darkQuery = () => matchMedia('(prefers-color-scheme: dark)')

function paint() {
  const root = document.documentElement
  root.dataset.theme = resolveMode(getMode(), darkQuery().matches)
  root.dataset.color = getColor()
  // The browser and status bar follow the page background.
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
  if (bg) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg))
}

export function setMode(id: ModeId) {
  localStorage.setItem(MODE_KEY, id)
  paint()
}

export function setColor(id: ColorId) {
  localStorage.setItem(COLOR_KEY, id)
  paint()
}

export function startTheme() {
  paint()
  darkQuery().addEventListener('change', paint)
}
