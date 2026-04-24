import type { ComponentChildren } from 'preact'

interface CardHeaderProps {
  rightButton?: ComponentChildren
}

export function CardHeader({ rightButton }: CardHeaderProps) {
  return (
    <div class="ext-card-header">
      <h3>
        <svg viewBox="0 0 48 48" fill="none" stroke-width="1.5" stroke-linecap="round">
          <circle
            class="icon-ring"
            cx="24"
            cy="24"
            r="17"
            fill="none"
            stroke-dasharray="17.802"
            stroke-dashoffset="17.802"
            stroke-linecap="round"
          />
          <g class="icon-arcs" fill="none">
            <path d="M 24 4 A 17.5 17.5 0 0 0 17.34 18.26" />
            <path d="M 17.91 22.21 A 17.5 17.5 0 0 0 41.32 34" />
            <path d="M 41.32 34 A 17.5 17.5 0 0 0 32.30 21.10" />
            <path d="M 28.60 19.62 A 17.5 17.5 0 0 0 6.68 34" />
            <path d="M 6.68 34 A 17.5 17.5 0 0 0 22.36 32.64" />
            <path d="M 25.49 30.17 A 17.5 17.5 0 0 0 24 4" />
          </g>
        </svg>
        ClickySim
      </h3>
      {rightButton}
    </div>
  )
}
