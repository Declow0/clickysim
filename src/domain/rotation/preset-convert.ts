import {
  type ConditionBlock,
  isConditionBlock,
  type PresetConditionBlock,
  type PresetEntryItem,
  type RotationEntry,
  type RotationStep,
} from './types'

/** Type guard for PresetConditionBlock */
function isPresetCondition(item: PresetEntryItem): item is PresetConditionBlock {
  return 'conditionType' in item
}

/**
 * Converts PresetEntryItem[] (storage format, no ids/charKeys) into RotationEntry[]
 * (in-memory format with generated ids). Nested conditions are preserved.
 */
export function presetItemsToRotation(
  items: PresetEntryItem[],
  charKey: string,
  idGen: () => string,
): RotationEntry[] {
  return items.map((item) => {
    if (isPresetCondition(item)) {
      return {
        id: idGen(),
        conditionType: item.conditionType,
        characterKey: charKey,
        ifSteps: presetItemsToRotation(item.ifSteps, charKey, idGen),
        elseSteps: presetItemsToRotation(item.elseSteps, charKey, idGen),
      } satisfies ConditionBlock
    }
    return {
      id: idGen(),
      characterKey: charKey,
      action: item.action,
      params: item.params ? { ...item.params } : {},
    } satisfies RotationStep
  })
}

/**
 * Converts RotationEntry[] into PresetEntryItem[] (storage format).
 * Strips ids and characterKeys (presets are per-character).
 */
export function rotationToPresetItems(entries: RotationEntry[]): PresetEntryItem[] {
  return entries.map((e) => {
    if (isConditionBlock(e)) {
      return {
        conditionType: e.conditionType,
        ifSteps: rotationToPresetItems(e.ifSteps),
        elseSteps: rotationToPresetItems(e.elseSteps),
      } satisfies PresetConditionBlock
    }
    const item: PresetEntryItem = { action: e.action }
    if (Object.keys(e.params).length > 0) item.params = { ...e.params }
    return item
  })
}
