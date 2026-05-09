import type { StatsBlock } from '@/domain/simulation/stats'
import { computeModePctDiff } from '@/domain/simulation/stats'
import type { DpsBreakdownEntry, DpsMetric, DpsScope, DpsStatMode } from '@/domain/simulation/types'
import { DpsBreakdown } from '@/features/simulation/DpsBreakdown'
import { StatsPanel } from '@/features/simulation/StatsPanel'
import { useTranslation } from '@/infrastructure/i18n/useTranslation'
import omniRaw from '@/shared/icons/omni.svg?raw'
import { svgUrl } from '@/shared/ui/action-icons'
import { Icon } from '@/shared/ui/Icon'

const OMNI_ICON = svgUrl(omniRaw)

interface SimulationResultsProps {
  breakdown: DpsBreakdownEntry[]
  totalStats: StatsBlock | null
  rotStats: StatsBlock | null
  dpsStatMode: DpsStatMode
  onStatModeChange: (mode: DpsStatMode) => void
  dpsScope: DpsScope
  onScopeChange: (scope: DpsScope) => void
  dpsMetric: DpsMetric
  onMetricChange: (metric: DpsMetric) => void
  cycles: number
  avatarUrls: Record<string, string>
  talentIcons: Record<string, { normal: string; skill: string; burst: string }>
}

export function SimulationResults({
  breakdown,
  totalStats,
  rotStats,
  dpsStatMode,
  onStatModeChange,
  dpsScope,
  onScopeChange,
  dpsMetric,
  onMetricChange,
  cycles,
  avatarUrls,
  talentIcons,
}: SimulationResultsProps) {
  const scopeStats = dpsScope === 'sim' ? totalStats : rotStats
  const { t } = useTranslation()

  return (
    <div class="rot-detail">
      {(totalStats || rotStats) && (
        <div class="rot-summary-row">
          {totalStats && <StatsPanel title="Simulation" stats={totalStats} />}
          {rotStats && <StatsPanel title="Rotation" stats={rotStats} />}
        </div>
      )}

      <div class="rot-panel breakdown-panel">
        <div class="breakdown-sel-row">
          <div class="breakdown-sel-group">
            {(['sim', 'rot'] as DpsScope[]).map((scope) => {
              const label = scope === 'sim' ? 'SIMULATION' : 'ROTATION'
              const isActive = dpsScope === scope
              return (
                <button
                  type="button"
                  key={scope}
                  class={`breakdown-mode-btn${isActive ? ' active' : ''}`}
                  onClick={() => onScopeChange(scope)}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <div class="breakdown-sel-group">
            {(['dps', 'dmg'] as DpsMetric[]).map((metric) => {
              const label = metric.toUpperCase()
              const isActive = dpsMetric === metric
              return (
                <button
                  type="button"
                  key={metric}
                  class={`breakdown-mode-btn${isActive ? ' active' : ''}`}
                  onClick={() => onMetricChange(metric)}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <div class="breakdown-sel-group">
            {(['min', 'mean', 'max'] as DpsStatMode[]).map((mode) => {
              const label = mode === 'mean' ? 'AVG' : mode.toUpperCase()
              const isActive = dpsStatMode === mode
              let pctSpan = null

              if (!isActive && scopeStats) {
                const pct = computeModePctDiff(scopeStats, dpsStatMode, mode)
                if (pct !== null) {
                  const cls = pct >= 0 ? 'up' : 'down'
                  const sign = pct >= 0 ? '+' : '\u2212'
                  pctSpan = (
                    <span class={`breakdown-mode-pct ${cls}`}>
                      {sign}
                      {Math.abs(pct)}%
                    </span>
                  )
                }
              }

              return (
                <button
                  type="button"
                  key={mode}
                  class={`breakdown-mode-btn${isActive ? ' active' : ''}`}
                  onClick={() => onStatModeChange(mode)}
                >
                  {label}
                  {pctSpan}
                </button>
              )
            })}
          </div>

          {breakdown.length > 0 && (
            <button type="button" class="breakdown-info" aria-label="Omni info" tabIndex={0}>
              <Icon name="info" size={14} />
              <span class="breakdown-info-tip" role="tooltip">
                <img src={OMNI_ICON} alt="" class="breakdown-info-tip-icon" />
                <span>
                  <strong>Omni</strong>
                  {' — '}
                  {t('ui.omniTooltip')}
                </span>
              </span>
            </button>
          )}
        </div>

        <DpsBreakdown
          entries={breakdown}
          avatarUrls={avatarUrls}
          talentIcons={talentIcons}
          scope={dpsScope}
          metric={dpsMetric}
          simTime={totalStats?.duration.mean ?? 1}
          rotTime={rotStats?.duration.mean ?? 1}
          cycles={cycles}
          statMode={dpsStatMode}
        />
      </div>
    </div>
  )
}
