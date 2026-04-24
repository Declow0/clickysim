import { CHAR_ACTION_PARAMS } from '@/data/char-action-params'
import { GCSIM_CHAR_PARAMS } from '@/data/char-params'
import { WEAPON_PARAM_DEFS } from '@/data/weapon-params'
import { charKeyToGcsim, weaponKeyToGcsim } from './keys'
import type { ActionParamDef, GcsimAction } from './types'

/** UI-only params always available for these actions (not gcsim params) */
export const UI_ONLY_PARAMS: Partial<Record<GcsimAction, ActionParamDef[]>> = {
  attack: [{ key: 'count', label: 'Count', type: 'number', default: 1 }],
  charge: [{ key: 'count', label: 'Count', type: 'number', default: 1 }],
  wait: [{ key: 'count', label: 'Frames', type: 'number', default: 60 }],
  pick_up_crystallize: [{ key: 'element', label: 'Element', type: 'number', default: 0 }],
}

/** Known gcsim param definitions (labels, types, defaults) */
export const PARAM_DEFS: Record<string, ActionParamDef> = {
  hold: { key: 'hold', label: 'Hold', type: 'boolean', default: false },
  collision: { key: 'collision', label: 'Collision', type: 'boolean', default: false },
  travel: { key: 'travel', label: 'Travel', type: 'number', min: 1 },
  weakspot: { key: 'weakspot', label: 'Weakspot', type: 'boolean', default: false },
  bullets: { key: 'bullets', label: 'Bullets', type: 'number', min: 1 },
  counter: { key: 'counter', label: 'Counter', type: 'number', default: 0, min: 0 },
  recast: { key: 'recast', label: 'Recast', type: 'boolean', default: false },
  short: { key: 'short', label: 'Short', type: 'boolean', default: false },
  perfect: { key: 'perfect', label: 'Perfect', type: 'boolean', default: false },
  short_hold: { key: 'short_hold', label: 'Short Hold', type: 'boolean', default: false },
  early_cancel: { key: 'early_cancel', label: 'Early Cancel', type: 'boolean', default: false },
  final: { key: 'final', label: 'Final', type: 'boolean', default: false },
  hitWeakPoint: { key: 'hitWeakPoint', label: 'Weak Point', type: 'boolean', default: false },
  hold_nostele: { key: 'hold_nostele', label: 'No Stele', type: 'boolean', default: false },
  hold_c4: { key: 'hold_c4', label: 'C4', type: 'boolean', default: false },
  glide_cancel: { key: 'glide_cancel', label: 'Glide Cancel', type: 'boolean', default: false },
  nobehind: { key: 'nobehind', label: 'No Behind', type: 'boolean', default: false },
  noscreen: { key: 'noscreen', label: 'No Screen', type: 'boolean', default: false },
  marked: { key: 'marked', label: 'Marked', type: 'number', default: 1, min: 1 },
  no_limit: { key: 'no_limit', label: 'No Limit', type: 'boolean', default: false },
  release: { key: 'release', label: 'Release', type: 'boolean', default: true },
  buffered: { key: 'buffered', label: 'Buffered', type: 'boolean', default: false },
  ticks: { key: 'ticks', label: 'Ticks', type: 'number', min: 1 },
  bunny: { key: 'bunny', label: 'Bunny', type: 'boolean', default: false },
  // Character-specific numeric params (frames / counts)
  bomblets: { key: 'bomblets', label: 'Bomblets', type: 'number', default: 0, min: 0 },
  bomb_delay: { key: 'bomb_delay', label: 'Bomb Delay', type: 'number', default: 0, min: 0 },
  f: { key: 'f', label: 'Frames', type: 'number', default: 0, min: 0 },
  illusion_delay: {
    key: 'illusion_delay',
    label: 'Illusion Delay',
    type: 'number',
    default: 0,
    min: 0,
  },
  c2_travel: { key: 'c2_travel', label: 'C2 Travel', type: 'number', default: 0, min: 0 },
  man_chai_delay: {
    key: 'man_chai_delay',
    label: 'Man Chai Delay',
    type: 'number',
    default: 0,
    min: 0,
  },
  ushihit: { key: 'ushihit', label: 'Ushi Hit', type: 'number', default: 0, min: 0 },
  prestack: { key: 'prestack', label: 'Prestack', type: 'number', default: 0, min: 0 },
  enter: { key: 'enter', label: 'Enter', type: 'number', default: 0, min: 0 },
  enter_delay: { key: 'enter_delay', label: 'Enter Delay', type: 'number', default: 0, min: 0 },
  'c6-travel': { key: 'c6-travel', label: 'C6 Travel', type: 'number', default: 0, min: 0 },
  direction: { key: 'direction', label: 'Direction', type: 'number', default: 0, min: 0 },
  hits: { key: 'hits', label: 'Hits', type: 'number', default: 0, min: 0 },
  mine_delay: { key: 'mine_delay', label: 'Mine Delay', type: 'number', default: 0, min: 0 },
  bounce: { key: 'bounce', label: 'Bounce', type: 'number', default: 0, min: 0 },
  mine: { key: 'mine', label: 'Mine', type: 'number', default: 0, min: 0 },
  vivid_travel: { key: 'vivid_travel', label: 'Vivid Travel', type: 'number', default: 0, min: 0 },
  c6_travel: { key: 'c6_travel', label: 'C6 Travel', type: 'number', default: 0, min: 0 },
  jade: { key: 'jade', label: 'Jade', type: 'number', default: 0, min: 0 },
  screen: { key: 'screen', label: 'Screen', type: 'number', default: 0, min: 0 },
  extend: { key: 'extend', label: 'Extend', type: 'number', default: 0, min: 0 },
  pickup_droplets: {
    key: 'pickup_droplets',
    label: 'Pickup Droplets',
    type: 'number',
    default: 0,
    min: 0,
  },
  wreath: { key: 'wreath', label: 'Wreath', type: 'number', default: 0, min: 0 },
  a4_delay: { key: 'a4_delay', label: 'A4 Delay', type: 'number', default: 0, min: 0 },
  kindling_travel: {
    key: 'kindling_travel',
    label: 'Kindling Travel',
    type: 'number',
    default: 0,
    min: 0,
  },
}

/** Auto-generate a param def for unknown keys */
function autoParamDef(key: string): ActionParamDef {
  return {
    key,
    label: key.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    type: 'number',
    default: 0,
    min: 0,
  }
}

/**
 * Get param defs for a specific action + character.
 * Returns UI-only params (always) + gcsim params (only if character supports them).
 */
export function getActionParamDefs(action: GcsimAction, charKey?: string): ActionParamDef[] {
  const uiParams = UI_ONLY_PARAMS[action] ?? []
  if (!charKey) return uiParams

  const gcsimKey = charKeyToGcsim(charKey)
  const supportedKeys = GCSIM_CHAR_PARAMS[gcsimKey]?.[action]
  if (!supportedKeys || supportedKeys.length === 0) return uiParams

  // Build gcsim param defs: char override > PARAM_DEFS > auto-generate
  const charOverrides = CHAR_ACTION_PARAMS[charKey]?.[action]
  const overrideMap = new Map(charOverrides?.map((p) => [p.key, p]) ?? [])

  const gcsimDefs = supportedKeys.map(
    (key) => overrideMap.get(key) ?? PARAM_DEFS[key] ?? autoParamDef(key),
  )

  return [...uiParams, ...gcsimDefs]
}

/**
 * Get weapon param defs for a given GO weapon key.
 * Returns empty array if weapon has no configurable params.
 */
export function getWeaponParamDefs(weaponKey: string): ActionParamDef[] {
  const gcsimKey = weaponKeyToGcsim(weaponKey)
  return WEAPON_PARAM_DEFS[gcsimKey] ?? []
}
