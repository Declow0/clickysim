import { useState } from 'preact/hooks'
import { ER_ICON_PATHS } from '@/data/er-icon'
import type { SimOptions } from '@/domain/rotation'
import { svgUrl } from '@/shared/ui/action-icons'

const erIconSrc = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${ER_ICON_PATHS.map(
    (p) =>
      `<path d="${p.d}" fill="rgba(255,255,255,0.55)"${p.opacity ? ` opacity="${p.opacity}"` : ''}/>`,
  ).join('')}</svg>`,
)

const MOON_PATH = 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'

/** Outlined crescent, baked white stroke — CSS filter greys it to match inactive state. */
const moonOutlineSrc = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${MOON_PATH}"/></svg>`,
)

/**
 * Gradient-filled crescent, lunarbloom (top) → white (bottom). Active state.
 * Matches outlined stroke-width=1.5 so the rendered bounding box is identical
 * to `moonOutlineSrc` — toggle becomes "same shape, fill in colour".
 */
const moonFilledSrc = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="g" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#c8efc4"/><stop offset="100%" stop-color="#ffffff"/></linearGradient></defs><path d="${MOON_PATH}" fill="url(#g)" stroke="url(#g)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
)

interface SimulationSettingsProps {
  options: SimOptions
  onChange: (options: SimOptions) => void
}

export function SimulationSettings({ options, onChange }: SimulationSettingsProps) {
  const [expanded, setExpanded] = useState(false)

  const update = (partial: Partial<SimOptions>) => {
    onChange({ ...options, ...partial })
  }

  return (
    <div class="settings-panel-wrap">
      <div
        class={`settings-summary${expanded ? ' expanded' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
        <span class="settings-label">Simulation</span>
        <span class="settings-info">
          <span class="info-group">
            {options.cycles} Rotations for {options.iterations} Iterations
          </span>
          <span class="settings-sep">|</span>
          <span class="info-group">Swap at {options.swapDelay} frames</span>
          {options.verdantDew > 0 && (
            <>
              <span class="settings-sep">|</span>
              <span class="info-group">
                <img src={moonFilledSrc} alt="" class="settings-moon-icon" />
                {options.verdantDew}
              </span>
            </>
          )}
          <span class="settings-sep">|</span>
          <span class="info-group">
            <img src={erIconSrc} alt="ER" class="settings-elem-icon" />
            {options.energyAmount} per {options.energyInterval[0]} - {options.energyInterval[1]}{' '}
            frames
          </span>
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
          {/* Rotations + Iterations */}
          <div class="settings-row">
            <label class="settings-lbl">Rotations</label>
            <input
              type="number"
              name="sim-cycles"
              class="settings-input-md"
              value={options.cycles}
              min={1}
              max={20}
              onInput={(e) =>
                update({
                  cycles: Math.max(1, parseInt((e.target as HTMLInputElement).value, 10) || 4),
                })
              }
            />
            <div class="field-group">
              <label class="settings-lbl">Iterations</label>
              <input
                type="number"
                name="sim-iterations"
                class="settings-input-md"
                value={options.iterations}
                min={100}
                max={10000}
                step={100}
                onInput={(e) =>
                  update({
                    iterations: Math.max(
                      100,
                      parseInt((e.target as HTMLInputElement).value, 10) || 1000,
                    ),
                  })
                }
              />
            </div>
          </div>

          <div class="settings-divider" />

          {/* Swap Delay */}
          <div class="settings-row">
            <label class="settings-lbl">Swap</label>
            <input
              type="number"
              name="sim-swap-delay"
              class="settings-input-md"
              value={options.swapDelay}
              min={0}
              max={100}
              onInput={(e) =>
                update({
                  swapDelay: Math.max(0, parseInt((e.target as HTMLInputElement).value, 10) || 0),
                })
              }
            />
            <span class="settings-hint">frames</span>
          </div>

          <div class="settings-divider" />

          {/* Energy: [amount] per [min] - [max] frames */}
          <div class="settings-row">
            <label class="settings-lbl">Energy</label>
            <input
              type="number"
              name="sim-energy-amount"
              class="settings-input-xs"
              value={options.energyAmount}
              min={0}
              max={10}
              onInput={(e) =>
                update({
                  energyAmount: Math.max(
                    0,
                    parseInt((e.target as HTMLInputElement).value, 10) || 0,
                  ),
                })
              }
            />
            <span class="settings-hint">per</span>
            <input
              type="number"
              name="sim-energy-every-min"
              class="settings-input-sm"
              value={options.energyInterval[0]}
              min={0}
              max={9999}
              onInput={(e) => {
                const v = Math.max(0, parseInt((e.target as HTMLInputElement).value, 10) || 0)
                update({ energyInterval: [v, options.energyInterval[1]] })
              }}
            />
            <span class="settings-hint">-</span>
            <input
              type="number"
              name="sim-energy-every-max"
              class="settings-input-sm"
              value={options.energyInterval[1]}
              min={0}
              max={9999}
              onInput={(e) => {
                const v = Math.max(0, parseInt((e.target as HTMLInputElement).value, 10) || 0)
                update({ energyInterval: [options.energyInterval[0], v] })
              }}
            />
            <span class="settings-hint">frames</span>
          </div>

          <div class="settings-divider" />

          {/* Verdant Dew */}
          <div class="settings-row">
            <label class="settings-lbl">Verdant Dew</label>
            <div class="verdant-moons">
              {[1, 2, 3].map((n) => {
                const active = n <= options.verdantDew
                return (
                  <button
                    type="button"
                    key={n}
                    class={`go-toggle is-icon verdant-moon${active ? ' active' : ''}`}
                    aria-label={`Verdant Dew ${n}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      update({ verdantDew: options.verdantDew === n ? 0 : n })
                    }}
                  >
                    <img src={active ? moonFilledSrc : moonOutlineSrc} alt="" />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
