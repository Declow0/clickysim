import CheckIcon from '@/shared/icons/actions/check.svg?react'
import CheckEmptyIcon from '@/shared/icons/actions/check-empty.svg?react'
import CloseIcon from '@/shared/icons/actions/close.svg?react'
import ConditionIcon from '@/shared/icons/actions/condition.svg?react'
import DeselectIcon from '@/shared/icons/actions/deselect.svg?react'
import GearIcon from '@/shared/icons/actions/gear.svg?react'
import InfoIcon from '@/shared/icons/actions/info.svg?react'
import TrashIcon from '@/shared/icons/actions/trash.svg?react'

const ICON_COMPONENTS = {
  gear: GearIcon,
  check: CheckIcon,
  checkEmpty: CheckEmptyIcon,
  close: CloseIcon,
  trash: TrashIcon,
  deselect: DeselectIcon,
  condition: ConditionIcon,
  info: InfoIcon,
} as const

export type IconName = keyof typeof ICON_COMPONENTS

interface IconProps {
  name: IconName
  size?: number
  color?: string
  title?: string
  className?: string
}

/**
 * Shared SVG icon component backed by ?react SVG imports.
 * Never hardcode <path d="..."> in feature components.
 */
export function Icon({ name, size = 14, color = 'currentColor', title, className }: IconProps) {
  const Component = ICON_COMPONENTS[name]
  return (
    <Component
      width={size}
      height={size}
      style={{ color }}
      {...(title ? { 'aria-label': title, role: 'img' } : {})}
      {...(className ? { class: className } : {})}
    />
  )
}
