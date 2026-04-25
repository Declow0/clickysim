import type { GcsimAction } from '@/domain/rotation'
// Action SVG raw imports
import aimRaw from '@/shared/icons/actions/aim.svg?raw'
import dashRaw from '@/shared/icons/actions/dash.svg?raw'
import jumpRaw from '@/shared/icons/actions/jump.svg?raw'
import waitRaw from '@/shared/icons/actions/wait.svg?raw'
import anemoRaw from '@/shared/icons/elements/anemo.svg?raw'
import cryoRaw from '@/shared/icons/elements/cryo.svg?raw'
import dendroRaw from '@/shared/icons/elements/dendro.svg?raw'
import electroRaw from '@/shared/icons/elements/electro.svg?raw'
import geoRaw from '@/shared/icons/elements/geo.svg?raw'
import hydroRaw from '@/shared/icons/elements/hydro.svg?raw'
import physicalRaw from '@/shared/icons/elements/physical.svg?raw'
// Element SVG raw imports
import pyroRaw from '@/shared/icons/elements/pyro.svg?raw'
import atkRaw from '@/shared/icons/stats/atk.svg?raw'
import cdRaw from '@/shared/icons/stats/cd.svg?raw'
import crRaw from '@/shared/icons/stats/cr.svg?raw'
import defRaw from '@/shared/icons/stats/def.svg?raw'
import emRaw from '@/shared/icons/stats/em.svg?raw'
import erRaw from '@/shared/icons/stats/er.svg?raw'
import healRaw from '@/shared/icons/stats/heal.svg?raw'
// Stat SVG raw imports
import hpRaw from '@/shared/icons/stats/hp.svg?raw'
import { getElementColor } from '@/shared/ui/theme'

export type TalentIconSet = { normal: string; skill: string; burst: string }
export type TalentIcons = Record<string, TalentIconSet>

export function svgUrl(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/** Raw SVG strings keyed by element name */
const ELEMENT_RAW: Record<string, string> = {
  pyro: pyroRaw,
  hydro: hydroRaw,
  cryo: cryoRaw,
  electro: electroRaw,
  anemo: anemoRaw,
  geo: geoRaw,
  dendro: dendroRaw,
  physical: physicalRaw,
}

/** Raw SVG strings keyed by stat key */
const STAT_RAW: Record<string, string> = {
  hp: hpRaw,
  atk: atkRaw,
  def: defRaw,
  em: emRaw,
  cr: crRaw,
  cd: cdRaw,
  er: erRaw,
  heal: healRaw,
}

/** Build a colored SVG data URI for an element icon (cached) */
const _elemIconCache: Record<string, string> = {}
export function elemIconUrl(element: string): string {
  if (_elemIconCache[element]) return _elemIconCache[element]
  const raw = ELEMENT_RAW[element]
  if (!raw) return ''
  const color = getElementColor(element)
  const colored = raw.replace(/currentColor/g, color)
  const url = svgUrl(colored)
  _elemIconCache[element] = url
  return url
}

/** Substitute 'white' for currentColor to produce the white action icon data URIs */
function whiteIconUrl(raw: string): string {
  return svgUrl(raw.replace(/currentColor/g, 'white'))
}

const ICON_AIM = whiteIconUrl(aimRaw)
const ICON_DASH = whiteIconUrl(dashRaw)
const ICON_JUMP = whiteIconUrl(jumpRaw)
const ICON_WAIT = whiteIconUrl(waitRaw)

export const ACTION_LABELS: Record<GcsimAction, string> = {
  attack: 'Normal Attack',
  charge: 'Charged Attack',
  aim: 'Aim',
  skill: 'Skill',
  burst: 'Burst',
  high_plunge: 'High Plunge',
  low_plunge: 'Low Plunge',
  dash: 'Dash',
  jump: 'Jump',
  walk: 'Walk',
  wait: 'Wait',
  pick_up_crystallize: 'Crystallize',
}

export const ACTION_DISPLAY: Record<string, string> = {
  attack: 'N',
  charge: 'C',
  aim: 'AIM',
  skill: 'E',
  burst: 'Q',
  high_plunge: 'HP',
  low_plunge: 'LP',
  dash: 'D',
  jump: 'J',
  walk: 'Walk',
  wait: 'Wait',
  pick_up_crystallize: 'Crystal',
}

export const CRYSTALLIZE_ELEMENTS = ['pyro', 'hydro', 'cryo', 'electro', 'any']

export function getActionIcon(
  action: GcsimAction,
  charKey?: string,
  talentIcons?: TalentIcons,
): string | null {
  if (action === 'aim') return ICON_AIM
  if (action === 'dash') return ICON_DASH
  if (action === 'jump') return ICON_JUMP
  if (action === 'wait') return ICON_WAIT
  if (action === 'pick_up_crystallize') return elemIconUrl('geo')
  if (!charKey || !talentIcons) return null
  const icons = talentIcons[charKey]
  if (!icons) return null
  if (
    action === 'attack' ||
    action === 'charge' ||
    action === 'high_plunge' ||
    action === 'low_plunge'
  )
    return icons.normal
  if (action === 'skill') return icons.skill
  if (action === 'burst') return icons.burst
  return null
}

export function formatParamBadge(
  params: Record<string, number | boolean>,
  action?: string,
): string | null {
  const parts: string[] = []
  for (const [key, value] of Object.entries(params)) {
    if (key === 'element' && typeof value === 'number' && action === 'pick_up_crystallize') {
      parts.push(CRYSTALLIZE_ELEMENTS[value] ?? 'any')
    } else if (typeof value === 'boolean' && value) parts.push(key)
    else if (typeof value === 'number') {
      // `count` is the UI-only repeat/frame param. For `wait` it represents
      // frames and is always rendered as `frames=N`. For attack/charge it is
      // the repeat count — shown as `×N` and hidden when trivially 1.
      if (key === 'count' && action === 'wait') parts.push(`frames=${value}`)
      else if (key === 'count' && value !== 1) parts.push(`×${value}`)
      else if (key !== 'count') parts.push(`${key}=${value}`)
    }
  }
  return parts.length > 0 ? parts.join(' ') : null
}

export function formatCharName(key: string): string {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2')
}

/** Build a stat icon data URI (colored, cached) */
const _statIconCache: Record<string, string> = {}
export function statIconUrl(stat: string): string {
  if (_statIconCache[stat]) return _statIconCache[stat]
  const raw = STAT_RAW[stat] ?? ELEMENT_RAW[stat]
  if (!raw) return ''
  const color = ELEMENT_RAW[stat] ? getElementColor(stat) : '#ccc'
  const colored = raw.replace(/currentColor/g, color)
  const url = svgUrl(colored)
  _statIconCache[stat] = url
  return url
}

/** GOOD stat key → display info: icon key + whether it's flat */
export const STAT_DISPLAY: Record<string, { icon: string; flat: boolean }> = {
  hp: { icon: 'hp', flat: true },
  hp_: { icon: 'hp', flat: false },
  atk: { icon: 'atk', flat: true },
  atk_: { icon: 'atk', flat: false },
  def: { icon: 'def', flat: true },
  def_: { icon: 'def', flat: false },
  eleMas: { icon: 'em', flat: true },
  critRate_: { icon: 'cr', flat: false },
  critDMG_: { icon: 'cd', flat: false },
  enerRech_: { icon: 'er', flat: false },
  heal_: { icon: 'heal', flat: false },
  physical_dmg_: { icon: 'physical', flat: false },
  anemo_dmg_: { icon: 'anemo', flat: false },
  geo_dmg_: { icon: 'geo', flat: false },
  electro_dmg_: { icon: 'electro', flat: false },
  hydro_dmg_: { icon: 'hydro', flat: false },
  pyro_dmg_: { icon: 'pyro', flat: false },
  cryo_dmg_: { icon: 'cryo', flat: false },
  dendro_dmg_: { icon: 'dendro', flat: false },
}
