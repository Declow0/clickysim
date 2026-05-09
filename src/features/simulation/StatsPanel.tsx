import type { StatsBlock } from '@/domain/simulation/stats'
import { StatSegment } from './StatSegment'

const fmtNum = (v: number): string => v.toLocaleString('en-US', { maximumFractionDigits: 0 })
const fmtSeconds = (v: number): string => `${v.toFixed(2)}s`

interface StatsPanelProps {
  title: 'Simulation' | 'Rotation'
  stats: StatsBlock
}

export function StatsPanel({ title, stats }: StatsPanelProps) {
  return (
    <div class="rot-panel">
      <div class="stats-block">
        <div class="block-title">{title}</div>
        <div class="stats-table">
          <div class="stat-label" />
          <div class="cell-tag c-avg">AVG</div>
          <div class="cell-tag c-min">MIN</div>
          <div class="cell-tag c-q2">Q{'\u2082'}</div>
          <div class="cell-tag c-max">MAX</div>
          <div />
          <StatSegment
            label="DPS"
            min={stats.min.dps}
            q2={stats.q2.dps}
            mean={stats.mean.dps}
            max={stats.max.dps}
            format={fmtNum}
          />
          <StatSegment
            label="DMG"
            min={stats.min.dmg}
            q2={stats.q2.dmg}
            mean={stats.mean.dmg}
            max={stats.max.dmg}
            format={fmtNum}
          />
          <StatSegment
            label="TIME"
            min={stats.duration.min}
            q2={stats.duration.q2}
            mean={stats.duration.mean}
            max={stats.duration.max}
            format={fmtSeconds}
          />
        </div>
      </div>
    </div>
  )
}
