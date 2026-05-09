// @vitest-environment happy-dom
import { render } from '@testing-library/preact'
import { describe, expect, it } from 'vitest'
import type { StatsBlock } from '@/domain/simulation/stats'
import { StatsPanel } from '../StatsPanel'

const stats: StatsBlock = {
  duration: { min: 28.6, q2: 29.04, mean: 29.15, max: 29.82 },
  mean: { dps: 109_570, dmg: 3_180_000 },
  q2: { dps: 108_310, dmg: 3_120_000 },
  min: { dps: 98_420, dmg: 2_840_000 },
  max: { dps: 116_290, dmg: 3_360_000 },
}

describe('StatsPanel', () => {
  it('renders the provided title', () => {
    const { getByText } = render(<StatsPanel title="Simulation" stats={stats} />)
    expect(getByText('Simulation')).toBeTruthy()
  })

  it('renders four header tags once (shared across rows): AVG, MIN, Q₂, MAX', () => {
    const { container } = render(<StatsPanel title="Simulation" stats={stats} />)
    const tags = Array.from(container.querySelectorAll('.cell-tag')).map((n) => n.textContent)
    expect(tags).toEqual(['AVG', 'MIN', 'Q\u2082', 'MAX'])
  })

  it('renders three row labels (DPS, DMG, TIME) plus the empty corner', () => {
    const { container } = render(<StatsPanel title="Simulation" stats={stats} />)
    const labels = Array.from(container.querySelectorAll('.stat-label')).map((n) =>
      n.textContent?.trim(),
    )
    expect(labels).toEqual(['', 'DPS', 'DMG', 'TIME'])
  })

  it('formats TIME values with 2 decimals + "s" suffix', () => {
    const { container } = render(<StatsPanel title="Simulation" stats={stats} />)
    const values = Array.from(container.querySelectorAll('.cell-value')).map((n) => n.textContent)
    expect(values).toContain('28.60s')
    expect(values).toContain('29.82s')
  })

  it('formats DPS/DMG values as integers with thousands separators', () => {
    const { container } = render(<StatsPanel title="Simulation" stats={stats} />)
    const values = Array.from(container.querySelectorAll('.cell-value')).map((n) => n.textContent)
    expect(values).toContain('109,570')
    expect(values).toContain('3,180,000')
  })

  it('renders 12 value cells (3 rows × 4 columns)', () => {
    const { container } = render(<StatsPanel title="Simulation" stats={stats} />)
    expect(container.querySelectorAll('.cell-value').length).toBe(12)
  })

  it('renders one spark column per data row (3 rows × 4 dots)', () => {
    const { container } = render(<StatsPanel title="Simulation" stats={stats} />)
    expect(container.querySelectorAll('.stat-spark').length).toBe(3)
    expect(container.querySelectorAll('.spark-dot').length).toBe(12)
  })
})
