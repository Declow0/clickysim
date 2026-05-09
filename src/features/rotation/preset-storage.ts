import type { PresetEntry } from '@/domain/rotation'
import { BOW_ACTIONS } from '@/domain/rotation'

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

/**
 * BOW_ACTIONS is the action superset (includes `aim` which melee characters
 * lack). Per-character action restrictions are enforced at the UI layer; this
 * validator only checks that an action name is a known gcsim action.
 */
const VALID_ACTION_NAMES = new Set<string>(BOW_ACTIONS)
const VALID_CONDITION_TYPES = new Set(['always', 'never', 'skill_ready', 'burst_ready', 'is_even'])

function storageKey(charKey: string): string {
  return `presets_${charKey}`
}

function isValidStep(s: JsonValue): boolean {
  if (typeof s !== 'object' || s === null || Array.isArray(s)) return false
  const step = s as Record<string, JsonValue>

  // Condition block
  if ('conditionType' in step) {
    if (typeof step.conditionType !== 'string' || !VALID_CONDITION_TYPES.has(step.conditionType))
      return false
    if (!Array.isArray(step.ifSteps) || !Array.isArray(step.elseSteps)) return false
    return (
      (step.ifSteps as JsonValue[]).every(isValidStep) &&
      (step.elseSteps as JsonValue[]).every(isValidStep)
    )
  }

  // Action step
  if (typeof step.action !== 'string' || !VALID_ACTION_NAMES.has(step.action)) return false
  if ('params' in step && step.params !== undefined) {
    if (typeof step.params !== 'object' || step.params === null || Array.isArray(step.params))
      return false
    const p = step.params as Record<string, JsonValue>
    if (!Object.values(p).every((v) => typeof v === 'number' || typeof v === 'boolean'))
      return false
  }
  return true
}

function isValidEntry(entry: JsonValue): entry is PresetEntry & JsonValue {
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return false
  const e = entry as Record<string, JsonValue>
  if (typeof e.name !== 'string' || e.name.length === 0) return false
  if (!Array.isArray(e.steps) || e.steps.length === 0) return false
  return e.steps.every(isValidStep)
}

export async function loadPresets(charKey: string): Promise<PresetEntry[]> {
  const key = storageKey(charKey)
  const result = await chrome.storage.local.get([key])
  const raw = result[key]
  if (!Array.isArray(raw)) return []
  return raw.filter(isValidEntry)
}

export async function savePreset(charKey: string, preset: PresetEntry): Promise<void> {
  const existing = await loadPresets(charKey)
  existing.push(preset)
  await chrome.storage.local.set({ [storageKey(charKey)]: existing })
}

export async function updatePreset(
  charKey: string,
  index: number,
  preset: PresetEntry,
): Promise<void> {
  const existing = await loadPresets(charKey)
  if (index < 0 || index >= existing.length) return
  existing[index] = preset
  await chrome.storage.local.set({ [storageKey(charKey)]: existing })
}

export async function deletePreset(charKey: string, index: number): Promise<void> {
  const existing = await loadPresets(charKey)
  if (index < 0 || index >= existing.length) return
  existing.splice(index, 1)
  await chrome.storage.local.set({ [storageKey(charKey)]: existing })
}
