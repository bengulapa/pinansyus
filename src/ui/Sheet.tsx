import { useEffect, useRef } from 'react'

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

// Modal sheet: focus moves in and is trapped, Escape and Android Back close it, focus returns on close.
export function Sheet({
  title, onClose, onCancel, footer, children,
}: {
  title: string
  onClose: () => void
  onCancel?: () => void
  footer: React.ReactNode
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const root = ref.current
    if (root && !root.contains(document.activeElement)) {
      root.querySelector('.body')?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    }
    history.pushState({ sheet: true }, '')
    let poppedByUser = false
    const onPop = () => {
      poppedByUser = true
      closeRef.current()
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      if (!poppedByUser && history.state?.sheet) history.back()
      previous?.focus()
    }
  }, [])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !ref.current) return
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div ref={ref} className="sheet" role="dialog" aria-modal="true" aria-label={title} onKeyDown={onKeyDown}>
      <header className="bar">
        {onCancel && <button onClick={onCancel}>Cancel</button>}
        <strong>{title}</strong>
        {onCancel && <span className="barpad" aria-hidden="true" />}
      </header>
      <div className="body">{children}</div>
      <footer className="foot">{footer}</footer>
    </div>
  )
}
