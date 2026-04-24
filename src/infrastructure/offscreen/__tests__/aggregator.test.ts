import { describe, expect, it } from 'vitest'
import { ResultAggregator } from '../aggregator'

describe('ResultAggregator', () => {
  it('computes mean DPS from iterations', () => {
    const agg = new ResultAggregator()
    agg.addIteration({ dps: 40000, duration: 20 })
    agg.addIteration({ dps: 50000, duration: 22 })
    agg.addIteration({ dps: 45000, duration: 21 })
    const result = agg.getResult('test config')
    expect(result.dps.mean).toBeCloseTo(45000, 0)
    expect(result.dps.min).toBe(40000)
    expect(result.dps.max).toBe(50000)
    expect(result.iterations).toBe(3)
  })

  it('computes standard deviation', () => {
    const agg = new ResultAggregator()
    agg.addIteration({ dps: 100, duration: 10 })
    agg.addIteration({ dps: 100, duration: 10 })
    const result = agg.getResult('config')
    expect(result.dps.sd).toBe(0)
  })

  it('handles single iteration', () => {
    const agg = new ResultAggregator()
    agg.addIteration({ dps: 50000, duration: 20 })
    const result = agg.getResult('config')
    expect(result.dps.mean).toBe(50000)
    expect(result.dps.sd).toBe(0)
    expect(result.iterations).toBe(1)
  })

  it('handles empty aggregator', () => {
    const agg = new ResultAggregator()
    const result = agg.getResult('config')
    expect(result.dps.mean).toBe(0)
    expect(result.iterations).toBe(0)
  })
})
