/**
 * Top-level gcsim config assembler. Composes options/energy/target lines
 * with per-character blocks and the rotation loop.
 *
 * Sub-modules:
 *   - config/artifact-stats.ts   — GOOD → gcsim stat conversion + aggregation
 *   - config/character-section.ts — per-character block (char/weapon/sets/stats)
 */

import type { EnemyConfig, RotationEntry, SimOptions } from '../rotation'
import { charKeyToGcsim, DEFAULT_SIM_OPTIONS, serializeRotation } from '../rotation'
import type { TeamCharacterData } from '../team'
import { generateCharacterConfig } from './config/character-section'

export { charKeyToGcsim, generateCharacterConfig }

/**
 * Builds the `target ...;` line. Returns the default 100M-HP boss line when
 * no enemy config is provided.
 */
function buildTargetLine(enemy: EnemyConfig | null): string {
  if (!enemy) return 'target lvl=100 resist=0.1 hp=100000000;'

  // Pick the first observed resistance as base; gcsim per-element overrides
  // are added as additive diffs from this base value.
  const resValues = Object.values(enemy.resistance)
  const baseResist = resValues.length > 0 ? resValues[0]! : 0.1
  let line = `target lvl=${enemy.level} resist=${baseResist} radius=${enemy.radius} pos=${enemy.position.x},${enemy.position.y} hp=${enemy.hp}`

  // freeze_resist=1 marks bosses (frozen=false in our config means "cannot be frozen")
  if (!enemy.frozen) line += ' freeze_resist=1'

  for (const [elem, val] of Object.entries(enemy.resistance)) {
    const diff = val - baseResist
    if (Math.abs(diff) > 0.001) line += ` ${elem}=${diff}`
  }

  // Element/physical immunities are emitted as very high additive resistance
  for (const [elem, immune] of Object.entries(enemy.immunityOverrides)) {
    if (immune) line += ` ${elem}=10`
  }

  return `${line};`
}

/**
 * Generates a complete gcsim config string.
 *
 * Overload 1 (legacy): generateFullConfig(team, rotationString, activeChar)
 * Overload 2 (new):    generateFullConfig(team, rotationSteps, enemyConfig, activeChar)
 *
 * The function detects the mode via typeof on the second argument.
 */
export function generateFullConfig(
  team: TeamCharacterData[],
  rotation: RotationEntry[] | string,
  enemyOrActiveChar: EnemyConfig | string,
  activeChar?: string,
  simOptions?: SimOptions,
  weaponParams?: Record<string, Record<string, number>>,
): string {
  let rotationBlock: string
  let enemy: EnemyConfig | null
  let active: string

  if (typeof rotation === 'string') {
    rotationBlock = rotation
    enemy = null
    active = typeof enemyOrActiveChar === 'string' ? enemyOrActiveChar : (activeChar ?? '')
  } else {
    rotationBlock = serializeRotation(rotation)
    enemy = typeof enemyOrActiveChar === 'object' ? enemyOrActiveChar : null
    active = activeChar ?? ''
  }

  const opts = simOptions ?? DEFAULT_SIM_OPTIONS
  const lines: string[] = []
  lines.push(`options iteration=${opts.iterations} swap_delay=${opts.swapDelay};`)
  if (opts.energyAmount > 0) {
    lines.push(
      `energy every interval=${opts.energyInterval[0]},${opts.energyInterval[1]} amount=${opts.energyAmount};`,
    )
  }
  if (opts.verdantDew > 0) {
    lines.push(`set_starting_verdant_dew(${opts.verdantDew});`)
  }

  lines.push(buildTargetLine(enemy))
  lines.push('')

  for (const char of team) {
    lines.push(generateCharacterConfig(char, weaponParams?.[char.key]))
    lines.push('')
  }

  // Empty rotation (Export with nothing in ActionStrip) → emit team config only,
  // no `active` line and no rotation loop. The result is still a valid gcsim
  // input that loads the team but has nothing to execute.
  if (!rotationBlock.trim()) {
    return lines.join('\n')
  }

  lines.push(`active ${active};`)
  lines.push('')

  const cycles = opts.cycles ?? 4
  if (cycles > 1) {
    lines.push(`for let i = 0; i < ${cycles}; i = i + 1 {`)
    for (const line of rotationBlock.split('\n')) {
      if (line.trim()) lines.push(`  ${line}`)
    }
    lines.push('}')
  } else {
    for (const line of rotationBlock.split('\n')) {
      if (line.trim()) lines.push(line)
    }
  }

  return lines.join('\n')
}
