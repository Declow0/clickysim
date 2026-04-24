import { useCallback, useState } from 'preact/hooks'

export interface PopoverPos {
  left: number
  top: number
}

/** Clamp popover so it doesn't overflow viewport edges (180px wide, 300px tall popover). */
function clampPos(rect: { left: number; top: number }): PopoverPos {
  const maxLeft = typeof window !== 'undefined' ? window.innerWidth - 194 : 9999
  const maxTop = typeof window !== 'undefined' ? window.innerHeight - 300 : 9999
  return {
    left: Math.max(4, Math.min(rect.left, maxLeft)),
    top: Math.max(4, Math.min(rect.top + 4, maxTop)),
  }
}

/**
 * Generic popover state. Tracks which id is open and its clamped viewport position.
 * Re-opening the same id closes; opening a different id swaps.
 */
export function usePopover() {
  const [openId, setOpenId] = useState<string | null>(null)
  const [pos, setPos] = useState<PopoverPos | null>(null)

  const open = useCallback((id: string, rect: { left: number; top: number }) => {
    setOpenId((prev) => {
      if (prev === id) {
        setPos(null)
        return null
      }
      setPos(clampPos(rect))
      return id
    })
  }, [])

  const close = useCallback(() => {
    setOpenId(null)
    setPos(null)
  }, [])

  return { openId, pos, open, close }
}
