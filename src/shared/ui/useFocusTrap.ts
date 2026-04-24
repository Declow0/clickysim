import type { RefObject } from 'preact'
import { useEffect } from 'preact/hooks'

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function getFocusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
  )
}

export function useFocusTrap(ref: RefObject<HTMLElement>, onClose?: () => void): void {
  useEffect(() => {
    const node = ref.current
    if (!node) return

    const rootNode = node.getRootNode() as Document | ShadowRoot
    const previousFocus = (rootNode as ShadowRoot).activeElement as HTMLElement | null

    const focusables = getFocusable(node)
    if (focusables.length > 0) {
      focusables[0]!.focus()
    } else {
      node.focus()
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose?.()
        return
      }
      if (e.key !== 'Tab') return
      const items = getFocusable(node as HTMLElement)
      if (items.length === 0) return
      const first = items[0]!
      const last = items[items.length - 1]!
      const active = (rootNode as ShadowRoot).activeElement as HTMLElement | null
      if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    node.addEventListener('keydown', onKeyDown)
    return () => {
      node.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus?.()
    }
  }, [ref, onClose])
}
