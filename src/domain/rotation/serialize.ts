import { charKeyToGcsim } from './keys'
import {
  type ConditionBlock,
  type GcsimAction,
  isConditionBlock,
  type RotationEntry,
} from './types'

/** Formats a condition expression for gcsim config */
export function formatConditionExpr(cond: ConditionBlock): string {
  switch (cond.conditionType) {
    case 'always':
      return 'true'
    case 'never':
      return 'false'
    case 'skill_ready': {
      const charKey = cond.characterKey ? charKeyToGcsim(cond.characterKey) : 'unknown'
      return `.${charKey}.skill.ready`
    }
    case 'burst_ready': {
      const charKey = cond.characterKey ? charKeyToGcsim(cond.characterKey) : 'unknown'
      return `.${charKey}.burst.ready`
    }
    case 'is_even':
      return 'i % 2 == 0'
  }
}

/** Indents each non-empty line by 2 spaces */
function indentBlock(text: string): string {
  return text
    .split('\n')
    .map((line) => (line.trim() ? `  ${line}` : line))
    .join('\n')
}

/** Serializes a ConditionBlock into gcsim if/else syntax */
function serializeCondition(cond: ConditionBlock): string {
  const expr = formatConditionExpr(cond)
  const ifBody = serializeRotation(cond.ifSteps)
  const elseBody = serializeRotation(cond.elseSteps)

  let result = `if ${expr} {\n${indentBlock(ifBody)}\n}`
  if (elseBody.trim()) {
    result += ` else {\n${indentBlock(elseBody)}\n}`
  }
  return result
}

/**
 * Actions that are standalone (no character prefix) in gcsim, e.g. `wait(60);`.
 * Only includes actions reachable from `GcsimAction`. Add a value here when
 * the corresponding action is added to the type union.
 */
const STANDALONE_ACTIONS = new Set<GcsimAction>(['wait'])

const CRYSTALLIZE_ELEMENTS = ['pyro', 'hydro', 'cryo', 'electro', 'any'] as const

/**
 * Serializes RotationEntry[] into gcsim rotation lines.
 *
 * gcsim syntax:
 * - Character actions: `kazuha attack:3;`, `zhongli skill[hold=1];`
 * - Standalone actions: `wait(60);`, `delay(30);` — no character prefix
 * - Conditional blocks: `if .kazuha.skill.ready { ... } else { ... }`
 */
export function serializeRotation(steps: readonly RotationEntry[]): string {
  if (steps.length === 0) return ''

  return steps
    .map((entry) => {
      if (isConditionBlock(entry)) {
        return serializeCondition(entry)
      }
      const step = entry
      if (step.action === 'pick_up_crystallize') {
        const elemIdx = typeof step.params.element === 'number' ? step.params.element : 0
        const elem = CRYSTALLIZE_ELEMENTS[elemIdx] ?? 'any'
        return `pick_up_crystallize("${elem}");`
      }

      if (STANDALONE_ACTIONS.has(step.action)) {
        const frames = typeof step.params.count === 'number' ? step.params.count : 60
        return `${step.action}(${frames});`
      }

      const name = charKeyToGcsim(step.characterKey)
      const count =
        typeof step.params.count === 'number' && step.params.count > 1
          ? `:${step.params.count}`
          : ''
      const bracketStr = formatBracketParams(step.params)
      // gcsim parser expects `action[params]:count` (params before repeater)
      return `${name} ${step.action}${bracketStr}${count};`
    })
    .join('\n')
}

function formatBracketParams(params: Record<string, number | boolean>): string {
  const parts: string[] = []
  for (const [key, value] of Object.entries(params)) {
    if (key === 'count') continue
    if (typeof value === 'boolean') {
      if (value) parts.push(`${key}=1`)
    } else if (typeof value === 'number' && value > 0) {
      parts.push(`${key}=${value}`)
    }
  }
  if (parts.length === 0) return ''
  return `[${parts.join(',')}]`
}
