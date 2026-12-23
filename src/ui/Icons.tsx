type IconProps = { size?: number }

export function PlusIcon({ size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function SettingsIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M10.26 2.15h3.48l.29 2.53 1.71.71 2-1.58 2.45 2.45-1.58 2 .71 1.71 2.53.29v3.48l-2.53.29-.71 1.71 1.58 2-2.45 2.45-2-1.58-1.71.71-.29 2.53h-3.48l-.29-2.53-1.71-.71-2 1.58-2.45-2.45 1.58-2-.71-1.71-2.53-.29v-3.48l2.53-.29.71-1.71-1.58-2 2.45-2.45 2 1.58 1.71-.71Z" />
      <circle cx="12" cy="12" r="3.25" />
    </svg>
  )
}

export function CheckIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

export function ChevronIcon({ direction, size = 22 }: IconProps & { direction: 'left' | 'right' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={direction === 'left' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
    </svg>
  )
}
