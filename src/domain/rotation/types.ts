import type { DamageTypeKey } from '../team'

/** gcsim action types */
export type GcsimAction =
  | 'attack'
  | 'charge'
  | 'aim'
  | 'skill'
  | 'burst'
  | 'high_plunge'
  | 'low_plunge'
  | 'dash'
  | 'jump'
  | 'walk'
  | 'wait'
  | 'pick_up_crystallize'

/** A single step in the rotation constructor */
export interface RotationStep {
  id: string
  characterKey: string
  action: GcsimAction
  params: Record<string, number | boolean>
}

/** Condition types for if/else blocks */
export type ConditionType = 'always' | 'never' | 'skill_ready' | 'burst_ready' | 'is_even'

/** A conditional block in the rotation (supports nesting) */
export interface ConditionBlock {
  id: string
  conditionType: ConditionType
  characterKey?: string
  ifSteps: RotationEntry[]
  elseSteps: RotationEntry[]
}

/** Union type for rotation array entries */
export type RotationEntry = RotationStep | ConditionBlock

/** Type guard for ConditionBlock */
export function isConditionBlock(entry: RotationEntry): entry is ConditionBlock {
  return 'conditionType' in entry
}

/**
 * Depth-first walk: returns the first RotationStep, descending into
 * condition blocks (if-branch first, then else-branch). Used to derive the
 * `active` character for gcsim — must look inside conditions because the
 * first character may only appear there.
 */
export function findFirstStep(entries: readonly RotationEntry[]): RotationStep | undefined {
  for (const entry of entries) {
    if (isConditionBlock(entry)) {
      const fromIf = findFirstStep(entry.ifSteps)
      if (fromIf) return fromIf
      const fromElse = findFirstStep(entry.elseSteps)
      if (fromElse) return fromElse
    } else {
      return entry
    }
  }
  return undefined
}

/** Enemy configuration (GO data + overrides) */
export interface EnemyConfig {
  level: number
  hp: number
  resistance: Record<string, number>
  position: { x: number; y: number }
  radius: number
  frozen: boolean
  immunityOverrides: Partial<Record<DamageTypeKey, boolean>>
}

/** Default enemy config */
export const DEFAULT_ENEMY_CONFIG: EnemyConfig = {
  level: 100,
  hp: 100000000,
  resistance: {},
  position: { x: 0, y: 2.4 },
  radius: 2,
  frozen: true,
  immunityOverrides: {},
}

/** Simulation options (gcsim options + energy line) */
export interface SimOptions {
  iterations: number
  swapDelay: number
  cycles: number
  energyInterval: [number, number]
  energyAmount: number
  verdantDew: number
}

export const DEFAULT_SIM_OPTIONS: SimOptions = {
  iterations: 1000,
  swapDelay: 12,
  cycles: 4,
  energyInterval: [480, 720],
  energyAmount: 1,
  verdantDew: 0,
}

/** Parameter definition for an action or weapon */
export interface ActionParamDef {
  key: string
  label: string
  type: 'number' | 'boolean'
  default?: number | boolean
  min?: number
}

/** Actions available for bow characters */
export const BOW_ACTIONS: GcsimAction[] = [
  'attack',
  'charge',
  'aim',
  'skill',
  'burst',
  'high_plunge',
  'low_plunge',
  'dash',
  'jump',
  'wait',
  'pick_up_crystallize',
]

/** Actions available for non-bow characters */
export const MELEE_ACTIONS: GcsimAction[] = [
  'attack',
  'charge',
  'skill',
  'burst',
  'high_plunge',
  'low_plunge',
  'dash',
  'jump',
  'wait',
  'pick_up_crystallize',
]

/** A condition block inside a preset sequence */
export interface PresetConditionBlock {
  conditionType: ConditionType
  ifSteps: PresetEntryItem[]
  elseSteps: PresetEntryItem[]
}

/** A single item in a preset sequence: either an action or a condition */
export type PresetEntryItem =
  | { action: GcsimAction; params?: Record<string, number | boolean> }
  | PresetConditionBlock

/** A saved rotation sequence for a character */
export interface PresetEntry {
  name: string
  steps: PresetEntryItem[]
}
