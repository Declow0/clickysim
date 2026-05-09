import { useState } from 'preact/hooks'

type StatSegmentLabel = 'DPS' | 'DMG' | 'TIME'
type StatCol = 'avg' | 'min' | 'q2' | 'max'

interface StatSegmentProps {
  label: StatSegmentLabel
  min: number
  q2: number
  mean: number
  max: number
  format: (n: number) => string
}

export function StatSegment({ label, min, q2, mean, max, format }: StatSegmentProps) {
  const [hovered, setHovered] = useState<StatCol | null>(null)
  const span = max - min
  const pct = (v: number): number => (span === 0 ? 50 : ((v - min) / span) * 100)

  const dotClass = (col: StatCol): string => {
    if (hovered === null) return ''
    return hovered === col ? ' highlighted' : ' dimmed'
  }
  const cellClass = (col: StatCol): string => {
    if (hovered === null || hovered === col) return ''
    return ' dimmed'
  }
  const enter = (col: StatCol) => () => setHovered(col)
  const leave = () => setHovered(null)

  return (
    <>
      <div class="stat-label">{label}</div>
      <div
        class={`cell-value c-avg${cellClass('avg')}`}
        onMouseEnter={enter('avg')}
        onMouseLeave={leave}
      >
        {format(mean)}
      </div>
      <div
        class={`cell-value c-min${cellClass('min')}`}
        onMouseEnter={enter('min')}
        onMouseLeave={leave}
      >
        {format(min)}
      </div>
      <div
        class={`cell-value c-q2${cellClass('q2')}`}
        onMouseEnter={enter('q2')}
        onMouseLeave={leave}
      >
        {format(q2)}
      </div>
      <div
        class={`cell-value c-max${cellClass('max')}`}
        onMouseEnter={enter('max')}
        onMouseLeave={leave}
      >
        {format(max)}
      </div>
      <div class="stat-spark">
        <div class="spark-line" />
        <div
          class={`spark-dot c-min${dotClass('min')}`}
          style={{ left: '0%' }}
          onMouseEnter={enter('min')}
          onMouseLeave={leave}
        />
        <div
          class={`spark-dot c-max${dotClass('max')}`}
          style={{ left: '100%' }}
          onMouseEnter={enter('max')}
          onMouseLeave={leave}
        />
        <div
          class={`spark-dot c-q2${dotClass('q2')}`}
          style={{ left: `${pct(q2)}%` }}
          onMouseEnter={enter('q2')}
          onMouseLeave={leave}
        />
        <div
          class={`spark-dot c-avg${dotClass('avg')}`}
          style={{ left: `${pct(mean)}%` }}
          onMouseEnter={enter('avg')}
          onMouseLeave={leave}
        />
      </div>
    </>
  )
}
