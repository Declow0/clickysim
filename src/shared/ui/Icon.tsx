import { ICON_PATHS, type IconName } from './action-icons'

interface IconProps {
  name: IconName
  size?: number
  color?: string
  title?: string
  className?: string
}

/**
 * Shared SVG icon component. All inline SVG paths must live in ICON_PATHS.
 * Never hardcode `<path d="...">` in feature components.
 */
export function Icon({ name, size = 14, color = 'currentColor', title, className }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={color}
      {...(title ? { 'aria-label': title, role: 'img' } : {})}
      {...(className ? { class: className } : {})}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
