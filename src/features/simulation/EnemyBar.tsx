import { useState } from 'preact/hooks'
import type { EnemyConfig } from '@/domain/rotation'
import type { ElementKey } from '@/domain/team'
import { elemIconUrl } from '@/shared/ui/action-icons'

const ELEMENTS: ElementKey[] = ['pyro', 'hydro', 'cryo', 'electro', 'anemo', 'geo', 'dendro']

interface EnemyBarProps {
  config: EnemyConfig
  onChange: (config: EnemyConfig) => void
}

function formatHp(hp: number): string {
  if (hp >= 1_000_000_000) return `${(hp / 1_000_000_000).toFixed(1)}B`
  if (hp >= 1_000_000) return `${(hp / 1_000_000).toFixed(0)}M`
  if (hp >= 1_000) return `${(hp / 1_000).toFixed(0)}K`
  return String(hp)
}

function ElemInline({ element }: { element: string }) {
  const src = elemIconUrl(element)
  if (!src) return null
  return <img src={src} alt={element} class="settings-elem-icon" />
}

export function EnemyBar({ config, onChange }: EnemyBarProps) {
  const [expanded, setExpanded] = useState(false)

  const update = (partial: Partial<EnemyConfig>) => {
    onChange({ ...config, ...partial })
  }

  const defaultResist = Object.values(config.resistance)[0] ?? 0.1

  return (
    <div class="settings-panel-wrap">
      <div
        class={`settings-summary${expanded ? ' expanded' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
        <span class="settings-label">Enemy Lv.{config.level}</span>
        <span class="settings-info">
          <span class="info-group">HP: {formatHp(config.hp)}</span>
          {ELEMENTS.map((el) => {
            const immune = config.immunityOverrides[el]
            const res = config.resistance[el] ?? defaultResist
            return (
              <span key={el} class={`info-group${immune ? ' immune' : ''}`}>
                <ElemInline element={el} />
                {immune ? '\u221e' : `${Math.round(res * 100)}%`}
              </span>
            )
          })}
        </span>
        <span class={`settings-chevron${expanded ? ' open' : ''}`}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            width="14"
            height="14"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </div>

      {expanded && (
        <div class="settings-body">
          {/* HP + Level */}
          <div class="settings-row">
            <label class="settings-lbl">HP</label>
            <input
              type="number"
              name="enemy-hp"
              class="settings-input-md"
              value={config.hp}
              min={1}
              step="any"
              onInput={(e) =>
                update({
                  hp: Math.max(1, parseInt((e.target as HTMLInputElement).value, 10) || 100000000),
                })
              }
            />
            <div class="field-group">
              <label class="settings-lbl" style={{ width: '36px' }}>
                Level
              </label>
              <input
                type="number"
                name="enemy-level"
                class="settings-input-md"
                value={config.level}
                min={1}
                max={100}
                onInput={(e) =>
                  update({
                    level: Math.max(
                      1,
                      Math.min(100, parseInt((e.target as HTMLInputElement).value, 10) || 90),
                    ),
                  })
                }
              />
            </div>
          </div>

          {/* Position X + Y + Radius */}
          <div class="settings-row">
            <label class="settings-lbl">Pos X</label>
            <input
              type="number"
              name="enemy-pos-x"
              class="settings-input-md"
              value={config.position.x}
              step="0.1"
              onInput={(e) =>
                update({
                  position: {
                    ...config.position,
                    x: parseFloat((e.target as HTMLInputElement).value) || 0,
                  },
                })
              }
            />
            <div class="field-group">
              <label class="settings-lbl" style={{ width: '36px' }}>
                Pos Y
              </label>
              <input
                type="number"
                name="enemy-pos-y"
                class="settings-input-xs"
                value={config.position.y}
                step="0.1"
                onInput={(e) =>
                  update({
                    position: {
                      ...config.position,
                      y: parseFloat((e.target as HTMLInputElement).value) || 0,
                    },
                  })
                }
              />
            </div>
            <div class="field-group">
              <label class="settings-lbl">Radius</label>
              <input
                type="number"
                name="enemy-radius"
                class="settings-input-xs"
                value={config.radius}
                step="0.5"
                min="0.5"
                onInput={(e) =>
                  update({ radius: parseFloat((e.target as HTMLInputElement).value) || 2 })
                }
              />
            </div>
          </div>

          {/* Frozen toggle button */}
          <div class="settings-row">
            <label class="settings-lbl">Frozen</label>
            <button
              type="button"
              class={`go-toggle frozen-btn${config.frozen ? ' active' : ''}`}
              onClick={() => update({ frozen: !config.frozen })}
            >
              <ElemInline element="cryo" />
              Can be frozen
            </button>
          </div>

          <div class="settings-divider" />

          {/* Immunities */}
          <div class="settings-row" style={{ alignItems: 'flex-start' }}>
            <label class="settings-lbl" style={{ paddingTop: '5px' }}>
              Immune
            </label>
            <div class="immunity-grid">
              {ELEMENTS.map((el) => (
                <button
                  type="button"
                  key={el}
                  class={`go-toggle immunity-btn${config.immunityOverrides[el] ? ' active' : ''}`}
                  style={{ color: `var(--${el})` }}
                  onClick={() =>
                    update({
                      immunityOverrides: {
                        ...config.immunityOverrides,
                        [el]: !config.immunityOverrides[el],
                      },
                    })
                  }
                >
                  <ElemInline element={el} />
                  {el.charAt(0).toUpperCase() + el.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
