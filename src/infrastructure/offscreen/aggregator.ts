import type { SimulationResult, SummaryStat } from '@/domain/simulation/types'

export class ResultAggregator {
  private dpsValues: number[] = []
  private durationValues: number[] = []
  private iterationCount = 0

  addIteration(rawResult: { dps: number; duration: number }): void {
    this.iterationCount++
    this.dpsValues.push(rawResult.dps)
    this.durationValues.push(rawResult.duration)
  }

  getResult(configFile: string): SimulationResult {
    return {
      dps: this.computeSummary(this.dpsValues),
      duration: this.computeSummary(this.durationValues),
      iterations: this.iterationCount,
      characterDps: [],
      sourceDps: [],
      sourceReactions: [],
      fieldTime: [],
      configFile,
      seed: '',
    }
  }

  private computeSummary(values: number[]): SummaryStat {
    if (values.length === 0) return { min: 0, max: 0, mean: 0, sd: 0 }
    const sorted = [...values].sort((a, b) => a - b)
    const sum = values.reduce((a, b) => a + b, 0)
    const mean = sum / values.length
    const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length
    return {
      min: sorted[0] ?? 0,
      max: sorted[sorted.length - 1] ?? 0,
      mean,
      sd: Math.sqrt(variance),
    }
  }
}
