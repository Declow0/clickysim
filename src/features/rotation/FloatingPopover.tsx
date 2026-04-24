import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import { useFocusTrap } from '@/shared/ui/useFocusTrap'
import type { PopoverPos } from './usePopover'

interface FloatingPopoverProps {
  pos: PopoverPos
  ariaLabel: string
  onClose: () => void
  children: ComponentChildren
  id?: string
}

/**
 * Renders children inside a fixed-position wrapper at `pos`.
 * Used for gear/condition popovers so they escape containers with `overflow: hidden`.
 */
export function FloatingPopover({ pos, ariaLabel, onClose, children, id }: FloatingPopoverProps) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusTrap(ref, onClose)
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={ariaLabel}
      tabIndex={-1}
      class="params-popover-floating"
      id={id}
      style={{
        position: 'fixed',
        left: `${pos.left}px`,
        top: `${pos.top}px`,
        zIndex: 30,
      }}
    >
      {children}
    </div>
  )
}
