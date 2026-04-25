import type { ComponentChildren } from 'preact'
import AppIcon from '@/shared/icons/app.svg?react'

interface CardHeaderProps {
  rightButton?: ComponentChildren
}

export function CardHeader({ rightButton }: CardHeaderProps) {
  return (
    <div class="ext-card-header">
      <h3>
        <AppIcon aria-hidden="true" width={36} height={36} />
        ClickySim
      </h3>
      {rightButton}
    </div>
  )
}
