import { type RefObject, useEffect, useState } from 'react'

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]'

/** Keeps Tab and Shift+Tab inside the dialog while `active`. */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !ref.current) return
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.tabIndex >= 0 && !el.matches(':disabled')
      )
      const at = items.indexOf(document.activeElement as HTMLElement)
      // Only step in at the edges, or when focus is not on any of the items.
      const leaving = at === -1 || at === (e.shiftKey ? 0 : items.length - 1)
      if (!leaving) return
      e.preventDefault()
      items[e.shiftKey ? items.length - 1 : 0]?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [ref, active])
}

/**
 * Focuses the dialog when it opens and returns focus to the control that opened it.
 * If that control is gone (its color was deleted or renamed), `fallback` gets the focus.
 */
export function useDialogFocus(ref: RefObject<HTMLElement | null>, fallback: string): void {
  // Read while rendering: making the page inert afterwards takes focus off the opener.
  const [opener] = useState(() => document.activeElement)
  useEffect(() => {
    ref.current?.focus()
    return () => {
      if (!(opener instanceof HTMLElement) || opener === document.body) return
      const target = opener.isConnected ? opener : document.querySelector<HTMLElement>(fallback)
      target?.focus()
    }
  }, [ref, opener, fallback])
}
