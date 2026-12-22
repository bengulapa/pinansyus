import { useEffect, useRef } from 'react'

// While `active`, a history entry is pushed so the Android Back button closes the layer instead of leaving the app.
export function useBackLayer(active: boolean, onBack: () => void) {
  const backRef = useRef(onBack)
  backRef.current = onBack

  useEffect(() => {
    if (!active) return
    history.pushState({ layer: true }, '')
    let popped = false
    const onPop = () => {
      // A sheet opened on top pushes and pops its own entry; only react once our entry is the one removed.
      if (history.state?.layer || history.state?.sheet) return
      popped = true
      backRef.current()
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      if (!popped && history.state?.layer) history.back()
    }
  }, [active])
}
