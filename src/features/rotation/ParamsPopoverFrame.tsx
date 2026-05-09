import type { ComponentChildren } from 'preact'
import { Icon } from '@/shared/ui/Icon'

interface ParamsPopoverFrameProps {
  title: string
  onApply: () => void
  onClose: () => void
  children: ComponentChildren
}

/**
 * Shared frame for popovers that edit a set of parameters.
 * Provides header (title + close) and footer (Apply button).
 */
export function ParamsPopoverFrame({ title, onApply, onClose, children }: ParamsPopoverFrameProps) {
  return (
    <div class="params-popover">
      <div class="params-popover-header">
        <span>{title}</span>
        <button type="button" class="btn-icon-sm" onClick={onClose} aria-label="Close">
          <Icon name="close" size={12} />
        </button>
      </div>
      {children}
      <button type="button" class="btn-primary is-compact" onClick={onApply}>
        Apply
      </button>
    </div>
  )
}
