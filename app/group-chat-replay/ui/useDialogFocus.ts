import { RefObject, useEffect } from 'react'

// While something is open over the slides, the keyboard and screen readers stay inside it. After,
// they go back to where they were.
export const useDialogFocus = (ref: RefObject<HTMLElement | null>, open: boolean) => {
  useEffect(() => {
    if (!open) return
    const before = document.activeElement
    const app = document.querySelector<HTMLElement>('.gcw.is-app')
    ref.current?.focus({ preventScroll: true })
    app?.setAttribute('inert', '')
    return () => {
      app?.removeAttribute('inert')
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true })
    }
  }, [open, ref])
}
