// @vitest-environment happy-dom
import { render } from '@testing-library/preact'
import { describe, expect, it } from 'vitest'
import { StatSegment } from '../StatSegment'

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 })

describe('StatSegment', () => {
  const props = { min: 100, q2: 140, mean: 160, max: 200, format: fmt } as const

  it('renders the row label', () => {
    const { getByText } = render(
      <div>
        <StatSegment label="DPS" {...props} />
      </div>,
    )
    expect(getByText('DPS')).toBeTruthy()
  })

  it('renders four value cells in column order: AVG, MIN, Q₂, MAX', () => {
    const { container } = render(
      <div>
        <StatSegment label="DPS" {...props} />
      </div>,
    )
    const values = Array.from(container.querySelectorAll('.cell-value')).map((n) => n.textContent)
    expect(values).toEqual(['160', '100', '140', '200'])
  })

  it('applies a color class to each value cell', () => {
    const { container } = render(
      <div>
        <StatSegment label="DPS" {...props} />
      </div>,
    )
    const cells = Array.from(container.querySelectorAll('.cell-value'))
    expect(cells[0]?.classList.contains('c-avg')).toBe(true)
    expect(cells[1]?.classList.contains('c-min')).toBe(true)
    expect(cells[2]?.classList.contains('c-q2')).toBe(true)
    expect(cells[3]?.classList.contains('c-max')).toBe(true)
  })

  it('renders a spark with a line and four colored dots', () => {
    const { container } = render(
      <div>
        <StatSegment label="DPS" {...props} />
      </div>,
    )
    expect(container.querySelector('.stat-spark .spark-line')).toBeTruthy()
    const dots = Array.from(container.querySelectorAll('.spark-dot'))
    expect(dots.length).toBe(4)
    const colorClasses = dots.map(
      (d) => Array.from(d.classList).find((c) => c.startsWith('c-')) ?? '',
    )
    expect(new Set(colorClasses)).toEqual(new Set(['c-min', 'c-max', 'c-q2', 'c-avg']))
  })

  it('positions MIN at 0%, MAX at 100%, interior dots by (v - min) / (max - min)', () => {
    // span = 100; q2=140 → 40%; mean=160 → 60%
    const { container } = render(
      <div>
        <StatSegment label="DPS" {...props} />
      </div>,
    )
    const get = (cls: string): string =>
      (container.querySelector(`.spark-dot.${cls}`) as HTMLElement | null)?.style.left ?? ''
    expect(get('c-min')).toBe('0%')
    expect(get('c-max')).toBe('100%')
    expect(get('c-q2')).toBe('40%')
    expect(get('c-avg')).toBe('60%')
  })

  it('clamps both interior dots to 50% when max equals min', () => {
    const { container } = render(
      <div>
        <StatSegment label="DPS" min={50} q2={50} mean={50} max={50} format={fmt} />
      </div>,
    )
    const get = (cls: string): string =>
      (container.querySelector(`.spark-dot.${cls}`) as HTMLElement | null)?.style.left ?? ''
    expect(get('c-q2')).toBe('50%')
    expect(get('c-avg')).toBe('50%')
  })
})
