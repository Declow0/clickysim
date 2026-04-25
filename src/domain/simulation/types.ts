/** gcsim config and result types */

export interface SimulationResult {
  dps: SummaryStat
  duration: SummaryStat
  iterations: number
  characterDps: FloatStat[]
  sourceDps: SourceStat[]
  sourceReactions: SourceStat[]
  fieldTime: FloatStat[]
  configFile: string
  seed: string
}

export interface SummaryStat {
  min: number
  max: number
  mean: number
  sd: number
  Q1?: number
  Q2?: number
  Q3?: number
}

interface FloatStat {
  min: number
  max: number
  mean: number
  sd: number
}

interface SourceStat {
  sources: Record<string, FloatStat>
}

export type RotationLevel = 'ideal' | 'normal' | 'simple'

export interface SimulationState {
  level: RotationLevel
  status: 'idle' | 'running' | 'done' | 'error'
  progress: number
  result: SimulationResult | null
  error: string | null
  cachedAt: number | null
}

export type DpsMetric = 'dps' | 'dmg'
export type DpsScope = 'rot' | 'sim'
export type DpsStatMode = 'mean' | 'min' | 'max'

export interface DpsBreakdownEntry {
  characterKey: string
  element: string
  rarity: number
  totalDps: number
  totalPct: number
  charMin: number
  charMax: number
  segments: DpsSegment[]
}

export interface CharWarning {
  charKey: string
  type: string
  label: string
}

export interface DpsSegment {
  sourceName: string
  element: string // character's element (unchanged)
  damageElement: string // actual damage element: element | 'physical' | 'omni'
  reaction: string | null
  dps: number
  dpsMin: number
  dpsMax: number
  pct: number
  isLunar: boolean
}

/** Raw gcsim result from WASM aggregator flush() */
export interface GcsimRawStats {
  dps?: {
    min: number
    max: number
    mean: number
    sd: number
    Q1?: number
    Q2?: number
    q2?: number
    Q3?: number
  }
  duration?: {
    min: number
    max: number
    mean: number
    sd: number
    Q1?: number
    Q2?: number
    q2?: number
    Q3?: number
  }
  iterations?: number
  character_dps?: Array<{ min?: number; max?: number; mean: number; sd?: number } | null>
  source_dps?: Array<{
    sources: Record<string, { min?: number; max?: number; mean: number; sd?: number }>
  }>
  failed_actions?: Array<Record<string, { mean: number }> | null>
  warnings?: Record<string, boolean>
}

export interface GcsimRawResult {
  hash?: string
  stats?: GcsimRawStats
  // Top-level fields are also valid (some versions don't nest under stats)
  dps?: GcsimRawStats['dps']
  duration?: GcsimRawStats['duration']
  iterations?: GcsimRawStats['iterations']
  character_dps?: GcsimRawStats['character_dps']
  source_dps?: GcsimRawStats['source_dps']
  failed_actions?: GcsimRawStats['failed_actions']
  warnings?: GcsimRawStats['warnings']
}
