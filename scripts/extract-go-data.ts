// Build-time data extraction script
// Reads Genshin Optimizer JSON/TS data files and writes compact TypeScript modules.
// Run: npm run extract-data

import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join, resolve } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const VENDOR = resolve(__dirname, '../vendor')
const GO_DATA = resolve(VENDOR, 'genshin-optimizer/libs/gi/stats/Data')
const GCSIM = resolve(VENDOR, 'gcsim')
const OUT_DIR = resolve(__dirname, '../src/data')
const HEADER = '// AUTO-GENERATED — do not edit. Run: npm run extract-data\n'

// ── helpers ────────────────────────────────────────────────────────────────

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf-8')) as T
}

function write(outFile: string, content: string): void {
  writeFileSync(outFile, content, 'utf-8')
  const kb = (content.length / 1024).toFixed(1)
  console.log(`  wrote ${outFile.replace(resolve(__dirname, '..'), '')}  (${kb} KB)`)
}

mkdirSync(OUT_DIR, { recursive: true })

// ── 1. char-stats.ts ───────────────────────────────────────────────────────

console.log('\n[1/18] Extracting character stats...')

interface RawCharData {
  key: string
  ele?: string
  weaponType: string
  rarity: number
  lvlCurves: Array<{ key: 'hp' | 'atk' | 'def'; base: number; curve: string }>
  ascensionBonus: Record<string, number[]>
}

const charStatsMap: Record<string, {
  key: string
  element: string
  weaponType: string
  rarity: number
  lvlCurves: Array<{ key: string; base: number; curve: string }>
  ascensionBonus: Record<string, number[]>
}> = {}

const charDir = join(GO_DATA, 'Characters')
for (const name of readdirSync(charDir)) {
  const dataPath = join(charDir, name, 'data.json')
  if (!existsSync(dataPath)) continue
  const raw = readJson<RawCharData>(dataPath)
  // Skip base Traveler (no element) and Traveler variant entries (they share stats with base Traveler)
  // For Traveler variants (TravelerAnemoM etc.) data.json doesn't exist — only skillParam.json
  charStatsMap[raw.key] = {
    key: raw.key,
    element: raw.ele ?? 'anemo', // Traveler base has no ele; default to anemo as placeholder
    weaponType: raw.weaponType,
    rarity: raw.rarity,
    lvlCurves: raw.lvlCurves.map(c => ({ key: c.key, base: c.base, curve: c.curve })),
    ascensionBonus: raw.ascensionBonus,
  }
}

{
  const lines = [
    HEADER,
    "import type { CharStatData } from '@/calc/types'\n",
    'export const charStats: Record<string, CharStatData> = ',
    JSON.stringify(charStatsMap, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'char-stats.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(charStatsMap).length} characters`)

// ── 2. char-talents.ts ─────────────────────────────────────────────────────

console.log('\n[2/18] Extracting character talents...')

interface RawSkillParam {
  auto?: number[][]
  skill?: number[][]
  burst?: number[][]
  [key: string]: number[][] | undefined
}

const talentMap: Record<string, Record<string, number[][]>> = {}

for (const name of readdirSync(charDir)) {
  const skillPath = join(charDir, name, 'skillParam.json')
  if (!existsSync(skillPath)) continue
  const raw = readJson<RawSkillParam>(skillPath)
  // Normalise: ensure auto/skill/burst exist (some chars may omit certain keys)
  const entry: Record<string, number[][]> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (Array.isArray(v)) entry[k] = v
  }
  talentMap[name] = entry
}

{
  const lines = [
    HEADER,
    "import type { TalentData } from '@/calc/types'\n",
    'export const charTalents: Record<string, TalentData> = ',
    JSON.stringify(talentMap, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'char-talents.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(talentMap).length} talent entries`)

// ── 3. weapon-stats.ts ─────────────────────────────────────────────────────

console.log('\n[3/18] Extracting weapon stats...')

interface RawWeaponData {
  weaponType: string
  rarity: number
  mainStat: { type: string; base: number; curve: string }
  subStat?: { type: string; base: number; curve: string }
  ascensionBonus: Record<string, number[]>
  refinementBonus: Record<string, number[]>
}

const weaponStatsMap: Record<string, {
  key: string
  weaponType: string
  rarity: number
  mainStat: { type: string; base: number; curve: string }
  subStat?: { type: string; base: number; curve: string }
  ascensionBonus: Record<string, number[]>
  refinementBonus: Record<string, number[]>
}> = {}

const weaponDir = join(GO_DATA, 'Weapons')
for (const wtype of ['Sword', 'Claymore', 'Polearm', 'Bow', 'Catalyst']) {
  const typeDir = join(weaponDir, wtype)
  for (const weaponName of readdirSync(typeDir)) {
    const dataPath = join(typeDir, weaponName, 'data.json')
    if (!existsSync(dataPath)) continue
    const raw = readJson<RawWeaponData>(dataPath)
    const entry: typeof weaponStatsMap[string] = {
      key: weaponName,
      weaponType: raw.weaponType,
      rarity: raw.rarity,
      mainStat: raw.mainStat,
      ascensionBonus: raw.ascensionBonus ?? {},
      refinementBonus: raw.refinementBonus ?? {},
    }
    if (raw.subStat) entry.subStat = raw.subStat
    weaponStatsMap[weaponName] = entry
  }
}

{
  const lines = [
    HEADER,
    "import type { WeaponStatData } from '@/calc/types'\n",
    'export const weaponStats: Record<string, WeaponStatData> = ',
    JSON.stringify(weaponStatsMap, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'weapon-stats.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(weaponStatsMap).length} weapons`)

// ── 4. growth-curves.ts ────────────────────────────────────────────────────

console.log('\n[4/18] Extracting growth curves...')

const charCurves = readJson<Record<string, number[]>>(join(GO_DATA, 'Characters', 'expCurve.json'))
const weapCurves = readJson<Record<string, number[]>>(join(GO_DATA, 'Weapons', 'expCurve.json'))

{
  const lines = [
    HEADER,
    '/** Character growth curves: curve name → 101-element array (index = level 0-90, extra for ascension) */',
    'export const charGrowthCurves: Record<string, number[]> = ',
    JSON.stringify(charCurves, null, 2),
    '\n',
    '/** Weapon growth curves: curve name → 101-element array */',
    'export const weaponGrowthCurves: Record<string, number[]> = ',
    JSON.stringify(weapCurves, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'growth-curves.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(charCurves).length} char curves, ${Object.keys(weapCurves).length} weapon curves`)

// ── 5. artifact-main.ts ────────────────────────────────────────────────────

console.log('\n[5/18] Extracting artifact main stats...')

const artifactMain = readJson<Record<string, Record<string, number[]>>>(
  join(GO_DATA, 'Artifacts', 'artifact_main.json')
)
const artifactSub = readJson<Record<string, Record<string, number[]>>>(
  join(GO_DATA, 'Artifacts', 'artifact_sub.json')
)

{
  const lines = [
    HEADER,
    '/** Artifact main stat values by rarity (keys: "1"-"5"), then stat key → array of values by +level */',
    'export const artifactMain: Record<string, Record<string, number[]>> = ',
    JSON.stringify(artifactMain, null, 2),
    '\n',
    '/** Artifact substat roll values by rarity (keys: "1"-"5"), then stat key → roll value arrays */',
    'export const artifactSub: Record<string, Record<string, number[]>> = ',
    JSON.stringify(artifactSub, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'artifact-main.ts'), lines.join('\n'))
}

console.log(`  -> rarities: ${Object.keys(artifactMain).join(', ')}`)

// ── 6. reaction-tables.ts ──────────────────────────────────────────────────

console.log('\n[6/18] Extracting reaction level multiplier tables...')

const statConstantsPath = resolve(
  VENDOR,
  'genshin-optimizer/libs/gi/keymap/src/StatConstants.ts'
)
const src = readFileSync(statConstantsPath, 'utf-8')

function extractNumberArray(src: string, varName: string): number[] {
  // Match: export const <varName> = [\n  num, // optional comment\n  ...  \n]
  const regex = new RegExp(
    `export\\s+const\\s+${varName}\\s*=\\s*\\[([\\s\\S]*?)\\]`,
    'm'
  )
  const match = src.match(regex)
  if (!match) throw new Error(`Could not find ${varName} in StatConstants.ts`)
  const body = match[1]
  // Strip all inline comments first, then extract all numeric tokens
  const stripped = body.replace(/\/\/[^\n]*/g, '')
  // Match all numeric tokens (including -1.0, decimals, etc.)
  const tokens = stripped.match(/-?[\d]+(?:\.[\d]+)?/g) ?? []
  return tokens.map(t => parseFloat(t))
}

const transLvlMultis = extractNumberArray(src, 'transformativeReactionLevelMultipliers')
const crystLvlMultis = extractNumberArray(src, 'crystallizeLevelMultipliers')

{
  const lines = [
    HEADER,
    '/**',
    ' * Level multipliers for transformative reactions (overloaded, electrocharged, superconduct,',
    ' * shattered, swirl, burning, bloom, burgeon, hyperbloom).',
    ' * Index = character level (0 = unused/-1, 1-90 = valid levels)',
    ' */',
    `export const transLvlMultis: number[] = ${JSON.stringify(transLvlMultis)}`,
    '\n',
    '/**',
    ' * Level multipliers for crystallize shield strength.',
    ' * Index = character level (0 = unused/-1, 1-90 = valid levels)',
    ' */',
    `export const crystallizeLvlMultis: number[] = ${JSON.stringify(crystLvlMultis)}`,
    '\n',
  ]
  write(join(OUT_DIR, 'reaction-tables.ts'), lines.join('\n'))
}

console.log(`  -> transLvlMultis[${transLvlMultis.length}], crystallizeLvlMultis[${crystLvlMultis.length}]`)

// ── 7. char-assets.ts ─────────────────────────────────────────────────────

console.log('\n[7/18] Extracting character asset mappings...')

const GO_ASSETS = resolve(VENDOR, 'genshin-optimizer/libs/gi/assets/src/gen/chars')

interface CharAssetEntry {
  avatar: string
  skill: string
  burst: string
  weaponType: string
}

const charAssetsMap: Record<string, CharAssetEntry> = {}

for (const charName of readdirSync(GO_ASSETS)) {
  const charDir = join(GO_ASSETS, charName)
  const indexPath = join(charDir, 'index.ts')
  if (!existsSync(indexPath)) continue

  // Read the character data to get key and weaponType
  const dataPath = join(GO_DATA, 'Characters', charName, 'data.json')
  let charKey = charName
  let weaponType = 'sword'
  if (existsSync(dataPath)) {
    const d = readJson<{ key: string; weaponType: string }>(dataPath)
    charKey = d.key
    weaponType = d.weaponType
  }

  // Scan directory for skill/burst filenames
  const files = readdirSync(charDir)
  const skillFile = files.find(f => f.startsWith('Skill_S_') && f.endsWith('.png'))
  const burstFile = files.find(f => f.startsWith('Skill_E_') && f.endsWith('.png'))

  // Scan directory for actual avatar filename (internal names differ from charName)
  const avatarFile = files.find(f => f.startsWith('UI_AvatarIcon_') && !f.includes('_Side_') && f.endsWith('.png'))
  // Asset filename prefixes (without extension, Vite adds hash at runtime)
  const avatar = avatarFile ? avatarFile.replace('.png', '') : `UI_AvatarIcon_${charName}`
  const skill = skillFile ? skillFile.replace('.png', '') : ''
  let burst = burstFile ? burstFile.replace('.png', '') : ''
  // GO's Vite build adds _HD suffix to burst icons at runtime
  if (burst && !burst.endsWith('_HD')) burst += '_HD'

  charAssetsMap[charKey] = { avatar, skill, burst, weaponType }
}

{
  const lines = [
    HEADER,
    'export interface CharAssetEntry {',
    '  avatar: string   // UI_AvatarIcon_{Name} (without hash/ext)',
    '  skill: string    // Skill_S_{Name}_01 (without hash/ext)',
    '  burst: string    // Skill_E_{Name}_01_HD (without hash/ext)',
    '  weaponType: string',
    '}\n',
    'export const charAssets: Record<string, CharAssetEntry> = ',
    JSON.stringify(charAssetsMap, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'char-assets.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(charAssetsMap).length} characters`)

// ── 8. er-icon.ts ────────────────────────────────────────────────────────

console.log('\n[8/18] Extracting Energy Recharge icon...')

const ER_ICON_PATH = resolve(
  VENDOR,
  'genshin-optimizer/libs/gi/svgicons/src/icons/Stats/EnerRechIcon.tsx'
)

const erSrc = readFileSync(ER_ICON_PATH, 'utf-8')
// Extract all <path ... /> from the JSX
const pathRegex = /<path\s+([^/]*?)\/>/g
const erPaths: Array<{ d: string; opacity?: string }> = []
let pathMatch: RegExpExecArray | null
while ((pathMatch = pathRegex.exec(erSrc)) !== null) {
  const attrs = pathMatch[1]
  const dMatch = attrs.match(/d="([^"]+)"/)
  const opMatch = attrs.match(/opacity="([^"]+)"/)
  if (dMatch) {
    const entry: { d: string; opacity?: string } = { d: dMatch[1].trim() }
    if (opMatch) entry.opacity = opMatch[1]
    erPaths.push(entry)
  }
}

{
  const lines = [
    HEADER,
    '/** Energy Recharge icon SVG paths (extracted from GO EnerRechIcon.tsx) */',
    `export const ER_ICON_PATHS: Array<{ d: string; opacity?: string }> = ${JSON.stringify(erPaths, null, 2)}`,
    '\n',
  ]
  write(join(OUT_DIR, 'er-icon.ts'), lines.join('\n'))
}

console.log(`  -> ${erPaths.length} paths`)

// ── 9. char-params.ts ─────────────────────────────────────────────────────

console.log('\n[9/18] Extracting gcsim character action params...')

const ACTION_NAMES = [
  'invalid', 'skill', 'burst', 'attack', 'charge',
  'high_plunge', 'low_plunge', 'aim', 'dash', 'jump', 'swap',
]

const gcsimCharsDir = join(GCSIM, 'internal/characters')
const charParamsMap: Record<string, Record<string, string[]>> = {}

/** Recursively find all _gen.go files under a directory */
function findGenFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      results.push(...findGenFiles(join(dir, entry.name)))
    } else if (entry.name.endsWith('_gen.go')) {
      results.push(join(dir, entry.name))
    }
  }
  return results
}

function parseParamKeys(content: string): Record<string, string[]> | null {
  const mapMatch = content.match(
    /var\s+paramKeysValidation\s*=\s*map\[action\.Action\]\[\]string\s*\{([\s\S]*?)\n\}/
  )
  if (!mapMatch) return null

  const params: Record<string, string[]> = {}
  const entryRegex = /(\d+)\s*:\s*\{([^}]*)\}/g
  let entry: RegExpExecArray | null
  while ((entry = entryRegex.exec(mapMatch[1])) !== null) {
    const actionIndex = parseInt(entry[1], 10)
    const actionName = ACTION_NAMES[actionIndex]
    if (!actionName || actionName === 'invalid') continue
    const keys = entry[2].match(/"([^"]+)"/g)?.map(s => s.replace(/"/g, '')) ?? []
    if (keys.length > 0) params[actionName] = keys
  }
  return Object.keys(params).length > 0 ? params : null
}

for (const charName of readdirSync(gcsimCharsDir)) {
  const charPath = join(gcsimCharsDir, charName)
  for (const genFile of findGenFiles(charPath)) {
    const content = readFileSync(genFile, 'utf-8')
    const params = parseParamKeys(content)
    if (!params) continue

    // Derive gcsim key from keys.XxxYyy registration
    const keysMatch = content.match(/keys\.(\w+),\s*ValidateParamKeys/)
    if (keysMatch) {
      // e.g. keys.AetherPyro → aetherpyro, but gcsim uses "aethertravelerpyro"
      // keys.Albedo → albedo
      const rawKey = keysMatch[1]
      // Traveler variants: AetherPyro → aethertravelerpyro, LumineElectro → luminetravelerelectro
      const travelerMatch = rawKey.match(/^(Aether|Lumine)([A-Z]\w+)$/)
      if (travelerMatch && charName === 'traveler') {
        const twin = travelerMatch[1].toLowerCase()
        const element = travelerMatch[2].toLowerCase()
        charParamsMap[`${twin}traveler${element}`] = params
      } else {
        charParamsMap[rawKey.toLowerCase()] = params
      }
    } else {
      charParamsMap[charName] = params
    }
  }
}

{
  // Sort keys for stable output
  const sorted = Object.keys(charParamsMap).sort()
  const entries = sorted.map(k => {
    const actions = Object.entries(charParamsMap[k])
      .map(([a, keys]) => `${a}: [${keys.map(p => `'${p}'`).join(', ')}]`)
      .join(', ')
    return `  ${k}: { ${actions} },`
  })
  const lines = [
    HEADER,
    '/**',
    ' * Auto-generated gcsim character action params.',
    ' * Maps gcsim character key → action → valid param keys.',
    ' * Source: gcsim paramKeysValidation in internal/characters/{char}/{char}_gen.go',
    ' *',
    ' * Only characters with non-empty params are listed.',
    ' * Characters not in this map have no configurable params.',
    ' */',
    'export const GCSIM_CHAR_PARAMS: Record<string, Record<string, string[]>> = {',
    ...entries,
    '}',
    '',
  ]
  write(join(OUT_DIR, 'char-params.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(charParamsMap).length} characters with params`)

// ── 10. burst-abilities.ts ────────────────────────────────────────────────

console.log('\n[10/18] Extracting gcsim burst ability names...')

const burstNames = new Set<string>()
const burstPrefixes: string[] = []

for (const charName of readdirSync(gcsimCharsDir)) {
  // Handle nested directories (traveler/common/element/)
  const burstPaths = [join(gcsimCharsDir, charName, 'burst.go')]

  // Check traveler subdirectories
  const commonDir = join(gcsimCharsDir, charName, 'common')
  if (existsSync(commonDir)) {
    for (const sub of readdirSync(commonDir)) {
      burstPaths.push(join(commonDir, sub, 'burst.go'))
    }
  }

  for (const burstPath of burstPaths) {
    if (!existsSync(burstPath)) continue
    const content = readFileSync(burstPath, 'utf-8')

    // Extract static Abil: "..." values
    const abilRegex = /Abil:\s+"([^"]+)"/g
    let abilMatch: RegExpExecArray | null
    while ((abilMatch = abilRegex.exec(content)) !== null) {
      burstNames.add(abilMatch[1])
    }

    // Extract fmt.Sprintf prefix patterns: Abil: fmt.Sprintf("Prefix %v", ...)
    const sprintfRegex = /Abil:\s+fmt\.Sprintf\("([^"]+?)[\s%]/g
    let sprintfMatch: RegExpExecArray | null
    while ((sprintfMatch = sprintfRegex.exec(content)) !== null) {
      const prefix = sprintfMatch[1].trim()
      if (prefix && !burstPrefixes.includes(prefix)) {
        burstPrefixes.push(prefix)
      }
    }
  }
}

{
  const sortedNames = [...burstNames].sort()
  const lines = [
    HEADER,
    '// Known gcsim burst ability source names.',
    '// Extracted from gcsim internal/characters/{char}/burst.go Abil fields.',
    '// Used to show the correct talent icon (burst vs skill) in DPS breakdown.',
    'export const BURST_ABILITY_NAMES: ReadonlySet<string> = new Set([',
    ...sortedNames.map(n => `  '${n.replace(/'/g, "\\'")}',`),
    '])',
    '',
    '/** Burst ability name prefixes for fmt.Sprintf patterns in gcsim */',
    'export const BURST_ABILITY_PREFIXES: readonly string[] = [',
    ...burstPrefixes.sort().map(p => `  '${p.replace(/'/g, "\\'")}',`),
    ']',
    '',
  ]
  write(join(OUT_DIR, 'burst-abilities.ts'), lines.join('\n'))
}

console.log(`  -> ${burstNames.size} burst names, ${burstPrefixes.length} prefixes`)

// ── 11. gcsim-chars.ts ────────────────────────────────────────────────────

console.log('\n[11/18] Extracting gcsim character key mappings...')

{
  // Step 1: Build charNames map from keys_char_gen.go and char.go
  // Map: EnumName (e.g. "Raiden", "LumineAnemo") → canonical string (e.g. "raiden", "lumineanemo")
  const gcsimCharNames = new Map<string, string>()

  const keysCharGenSrc = readFileSync(
    join(GCSIM, 'pkg/core/keys/keys_char_gen.go'),
    'utf-8'
  )
  const charGoSrc = readFileSync(
    join(GCSIM, 'pkg/core/keys/char.go'),
    'utf-8'
  )

  // Parse: charNames[EnumName] = "canonicalname"
  const charNamesRegex = /charNames\[(\w+)\]\s*=\s*"([^"]+)"/g
  for (const src of [keysCharGenSrc, charGoSrc]) {
    let m: RegExpExecArray | null
    // Reset lastIndex for each source
    charNamesRegex.lastIndex = 0
    while ((m = charNamesRegex.exec(src)) !== null) {
      gcsimCharNames.set(m[1], m[2])
    }
  }

  // Also parse the static array in char.go: var charNames = [EndCharKeys]string{ "...", ... }
  // These cover Traveler variants defined positionally (AetherAnemo=1 → "aetheranemo", etc.)
  // Map Go enum const names to their positions
  // Extract the static array values
  const staticArrayMatch = charGoSrc.match(/var charNames\s*=\s*\[[^\]]*\]string\{([\s\S]*?)\}/)
  if (staticArrayMatch) {
    const arrayBody = staticArrayMatch[1]
    const stringVals = [...arrayBody.matchAll(/"([^"]*)"/g)].map(m2 => m2[1])
    // Order: NoChar(0)="", AetherAnemo(1)="aetheranemo", LumineAnemo(2)="lumineanemo", ...
    const staticEnumOrder = [
      'NoChar', 'AetherAnemo', 'LumineAnemo', 'AetherGeo', 'LumineGeo',
      'AetherElectro', 'LumineElectro', 'AetherDendro', 'LumineDendro',
      'AetherHydro', 'LumineHydro', 'AetherPyro', 'LuminePyro',
      'AetherCryo', 'LumineCryo', 'Aether', 'Lumine',
    ]
    for (let i = 0; i < staticEnumOrder.length && i < stringVals.length; i++) {
      const enumName = staticEnumOrder[i]
      const val = stringVals[i]
      if (enumName && val && val !== '') {
        gcsimCharNames.set(enumName, val)
      }
    }
  }

  // Step 2: Build alias→EnumName map from shortcut/characters.go
  const shortcutSrc = readFileSync(
    join(GCSIM, 'pkg/shortcut/characters.go'),
    'utf-8'
  )
  const aliasToEnum = new Map<string, string>()
  const aliasRegex = /"([^"]+)"\s*:\s*keys\.(\w+)/g
  let am: RegExpExecArray | null
  while ((am = aliasRegex.exec(shortcutSrc)) !== null) {
    aliasToEnum.set(am[1], am[2])
  }

  // Step 3: Parse GO character keys from character.ts
  const goCharSrc = readFileSync(
    resolve(VENDOR, 'genshin-optimizer/libs/gi/consts/src/character.ts'),
    'utf-8'
  )
  // Extract nonTravelerCharacterKeys array
  const nonTravelerMatch = goCharSrc.match(
    /export const nonTravelerCharacterKeys\s*=\s*\[([\s\S]*?)\]\s*as const/
  )
  const allTravelerMatch = goCharSrc.match(
    /export const allTravelerKeys\s*=\s*\[([\s\S]*?)\]\s*as const/
  )
  const goCharKeys: string[] = []
  for (const match of [nonTravelerMatch, allTravelerMatch]) {
    if (match) {
      const keys2 = [...match[1].matchAll(/'([^']+)'/g)].map(m2 => m2[1])
      goCharKeys.push(...keys2)
    }
  }

  // Build reverse map: canonical name → canonical name (for suffix fallback)
  const canonicalNames = new Set(gcsimCharNames.values())

  // Step 4: Build GO → gcsim mapping
  const goToGcsimChar: Record<string, string> = {}
  for (const goKey of goCharKeys) {
    const lower = goKey.toLowerCase()
    // Try direct alias lookup first (handles most cases)
    const enumName = aliasToEnum.get(lower)
    if (enumName) {
      const canonical = gcsimCharNames.get(enumName)
      if (canonical) {
        goToGcsimChar[goKey] = canonical
        continue
      }
    }
    // Fallback: check if lowered GO key is itself a canonical name
    if (canonicalNames.has(lower)) {
      goToGcsimChar[goKey] = lower
      continue
    }
    // Fallback: check if any canonical name is a suffix of the lowered GO key
    // Handles cases like YumemizukiMizuki → "mizuki" (canonical)
    for (const canonical of canonicalNames) {
      if (canonical.length >= 3 && lower.endsWith(canonical) && aliasToEnum.has(canonical)) {
        goToGcsimChar[goKey] = canonical
        break
      }
    }
  }

  // Sort alphabetically
  const sortedEntries = Object.entries(goToGcsimChar).sort(([a], [b]) => a.localeCompare(b))
  const recordBody = sortedEntries.map(([goKey, gcsimKey]) => `  ${goKey}: '${gcsimKey}',`).join('\n')

  const lines = [
    HEADER,
    '/** GO character key → gcsim canonical character key. Only characters supported in both GO and gcsim. */',
    'export const GO_TO_GCSIM_CHAR: Record<string, string> = {',
    recordBody,
    '}',
    '',
    '/** Set of all gcsim-supported character keys (canonical names from GO intersection). */',
    'export const GCSIM_CHAR_KEYS: ReadonlySet<string> = new Set(Object.values(GO_TO_GCSIM_CHAR))',
    '',
  ]
  write(join(OUT_DIR, 'gcsim-chars.ts'), lines.join('\n'))
  console.log(`  -> ${sortedEntries.length} GO↔gcsim character mappings`)
}

// ── 12. gcsim-weapons.ts ──────────────────────────────────────────────────

console.log('\n[12/18] Extracting gcsim weapon key mappings...')

{
  // Step 1: Parse gcsim weapon names from weapon.go
  const weaponGoSrc = readFileSync(
    join(GCSIM, 'pkg/core/keys/weapon.go'),
    'utf-8'
  )
  const gcsimWeaponNamesSet = new Set<string>()
  const weapArrayMatch = weaponGoSrc.match(
    /var weaponNames\s*=\s*\[\]string\{([\s\S]*?)\}/
  )
  if (weapArrayMatch) {
    // Use \t prefix to avoid matching across the inter-entry ",\n\t" separator
    for (const m of weapArrayMatch[1].matchAll(/\t"([^"]+)"/g)) {
      gcsimWeaponNamesSet.add(m[1])
    }
  }

  // Step 2: Parse GO weapon keys from weapon.ts (all allWeaponXxxKeys arrays)
  const goWeaponSrc = readFileSync(
    resolve(VENDOR, 'genshin-optimizer/libs/gi/consts/src/weapon.ts'),
    'utf-8'
  )
  const goWeaponKeys: string[] = []
  const weapArrayRegex = /export const allWeapon\w+Keys\s*=\s*\[([\s\S]*?)\]\s*as const/g
  let wm: RegExpExecArray | null
  while ((wm = weapArrayRegex.exec(goWeaponSrc)) !== null) {
    const keys2 = [...wm[1].matchAll(/'([^']+)'/g)].map(m2 => m2[1])
    goWeaponKeys.push(...keys2)
  }

  // Step 3: Build GO → gcsim mapping
  const goToGcsimWeapon: Record<string, string> = {}
  for (const goKey of goWeaponKeys) {
    const lower = goKey.toLowerCase()
    if (gcsimWeaponNamesSet.has(lower)) {
      goToGcsimWeapon[goKey] = lower
    }
  }

  const sortedEntries = Object.entries(goToGcsimWeapon).sort(([a], [b]) => a.localeCompare(b))
  const recordBody = sortedEntries.map(([goKey, gcsimKey]) => `  ${goKey}: '${gcsimKey}',`).join('\n')

  const lines = [
    HEADER,
    '/** GO weapon key → gcsim canonical weapon key. Only weapons supported in both GO and gcsim. */',
    'export const GO_TO_GCSIM_WEAPON: Record<string, string> = {',
    recordBody,
    '}',
    '',
    '/** Set of all gcsim-supported weapon keys (canonical names from GO intersection). */',
    'export const GCSIM_WEAPON_KEYS: ReadonlySet<string> = new Set(Object.values(GO_TO_GCSIM_WEAPON))',
    '',
  ]
  write(join(OUT_DIR, 'gcsim-weapons.ts'), lines.join('\n'))
  console.log(`  -> ${sortedEntries.length} GO↔gcsim weapon mappings`)
}

// ── 13. gcsim-sets.ts ─────────────────────────────────────────────────────

console.log('\n[13/18] Extracting gcsim artifact set key mappings...')

{
  // Step 1: Parse gcsim set names from sets.go
  const setsGoSrc = readFileSync(
    join(GCSIM, 'pkg/core/keys/sets.go'),
    'utf-8'
  )
  const gcsimSetNamesSet = new Set<string>()
  const setsArrayMatch = setsGoSrc.match(
    /var setNames\s*=\s*\[\]string\{([\s\S]*?)\}/
  )
  if (setsArrayMatch) {
    // Use \t prefix to avoid matching across the inter-entry ",\n\t" separator
    for (const m of setsArrayMatch[1].matchAll(/\t"([^"]+)"/g)) {
      gcsimSetNamesSet.add(m[1])
    }
  }

  // Step 2: Parse GO artifact set keys from artifact.ts
  const goArtifactSrc = readFileSync(
    resolve(VENDOR, 'genshin-optimizer/libs/gi/consts/src/artifact.ts'),
    'utf-8'
  )
  const goSetKeys: string[] = []
  const setArrayMatch = goArtifactSrc.match(
    /export const allArtifactSetKeys\s*=\s*\[([\s\S]*?)\]\s*as const/
  )
  if (setArrayMatch) {
    for (const m of setArrayMatch[1].matchAll(/'([^']+)'/g)) {
      goSetKeys.push(m[1])
    }
  }

  // Step 3: Build GO → gcsim mapping
  const goToGcsimSet: Record<string, string> = {}
  for (const goKey of goSetKeys) {
    const lower = goKey.toLowerCase()
    if (gcsimSetNamesSet.has(lower)) {
      goToGcsimSet[goKey] = lower
    }
  }

  const sortedEntries = Object.entries(goToGcsimSet).sort(([a], [b]) => a.localeCompare(b))
  const recordBody = sortedEntries.map(([goKey, gcsimKey]) => `  ${goKey}: '${gcsimKey}',`).join('\n')

  // Step 4: Build GO setKey → numeric asset ID mapping from artifactIdMap
  const artifactMapSrc = readFileSync(
    resolve(VENDOR, 'genshin-optimizer/libs/gi/dm/src/mapping/artifact.ts'),
    'utf-8',
  )
  const setKeyToId: Record<string, string> = {}
  for (const m of artifactMapSrc.matchAll(/(\d+):\s*'([^']+)'/g)) {
    setKeyToId[m[2]] = m[1]
  }
  const sortedIdEntries = Object.entries(setKeyToId).sort(([a], [b]) => a.localeCompare(b))
  const idRecordBody = sortedIdEntries.map(([setKey, id]) => `  ${setKey}: '${id}',`).join('\n')

  const lines = [
    HEADER,
    '/** GO artifact set key → gcsim canonical set key. Only sets supported in both GO and gcsim. */',
    'export const GO_TO_GCSIM_SET: Record<string, string> = {',
    recordBody,
    '}',
    '',
    '/** Set of all gcsim-supported artifact set keys (canonical names from GO intersection). */',
    'export const GCSIM_SET_KEYS: ReadonlySet<string> = new Set(Object.values(GO_TO_GCSIM_SET))',
    '',
    '/** GO artifact set key → numeric asset ID (used in UI_RelicIcon_{id}_{slot} URLs). */',
    'export const GO_SET_KEY_TO_ID: Record<string, string> = {',
    idRecordBody,
    '}',
    '',
  ]
  write(join(OUT_DIR, 'gcsim-sets.ts'), lines.join('\n'))
  console.log(`  -> ${sortedEntries.length} GO↔gcsim set mappings`)
}

// ── 14. direct-lunar-sources.ts ──────────────────────────────────────────────

console.log('\n[14/18] Extracting direct lunar damage sources from gcsim...')

/** Recursively find all `.go` files under a directory. */
function walkGoFiles(dir: string): string[] {
  const out: string[] = []
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkGoFiles(full))
    else if (entry.isFile() && entry.name.endsWith('.go')) out.push(full)
  }
  return out
}

/**
 * Extract direct-lunar ability names for a single gcsim character.
 *
 * gcsim tags direct-lunar damage via `attacks.AttackTagDirectLunarCharged` or
 * `AttackTagDirectLunarBloom` on an `info.AttackInfo` value. The ability name
 * lives on the `Abil` field of the same value. Three patterns appear in
 * gcsim source:
 *
 *   1. Literal in struct initializer:
 *        ai := info.AttackInfo{ Abil: "X", AttackTag: attacks.AttackTagDirectLunarCharged, ... }
 *   2. Paired reassignment (ai was some other tag previously):
 *        ai.Abil = "X"
 *        ai.AttackTag = attacks.AttackTagDirectLunarBloom
 *   3. Reassignment of Abil only, keeping an already-lunar tag from a prior block:
 *        ai := info.AttackInfo{ Abil: "Y", AttackTag: attacks.AttackTagDirectLunarCharged, ... }
 *        ...
 *        ai.Abil = "X"   // still lunar because AttackTag wasn't changed
 *
 * Additionally, `Abil` can be a local const identifier (e.g. `c6SkillHitName`)
 * that's declared in a `const (...)` block as `<ident> = "..."`.
 */
function extractDirectLunarSources(): Record<string, Record<string, string>> {
  const result: Record<string, Record<string, string>> = {}
  const charRoots = join(GCSIM, 'internal/characters')
  if (!existsSync(charRoots)) return result

  for (const charName of readdirSync(charRoots)) {
    const charDir = join(charRoots, charName)
    const files = walkGoFiles(charDir)
    const abilitiesByType: Record<string, string> = {}

    // Resolve Go const declarations across all files in this character package.
    // Matches simple `<ident> = "<literal>"` lines inside or outside `const (...)` blocks.
    const constMap: Record<string, string> = {}
    for (const file of files) {
      const src = readFileSync(file, 'utf-8')
      for (const m of src.matchAll(/^\s*(\w+)\s*=\s*"([^"]+)"/gm)) {
        constMap[m[1]!] = m[2]!
      }
    }

    function resolveAbil(token: string): string | null {
      const literal = token.match(/^"([^"]+)"$/)
      if (literal) return literal[1]!
      const ident = token.match(/^(\w+)$/)
      if (ident && constMap[ident[1]!]) return constMap[ident[1]!]!
      return null
    }

    for (const file of files) {
      const src = readFileSync(file, 'utf-8')

      // Pattern 1: struct initializer blocks containing an AttackTagDirectLunar tag.
      // We match an AttackInfo{...} or similar struct body containing both `Abil:` and
      // the lunar tag inside the same brace group.
      const blockRegex = /\{([^{}]*AttackTagDirectLunar(?:Charged|Bloom)[^{}]*)\}/g
      let blockMatch: RegExpExecArray | null
      while ((blockMatch = blockRegex.exec(src)) !== null) {
        const body = blockMatch[1]!
        const tagMatch = body.match(/AttackTagDirectLunar(Charged|Bloom)/)
        if (!tagMatch) continue
        const reactionType = tagMatch[1] === 'Charged' ? 'lunarcharged' : 'lunarbloom'
        const abilMatch = body.match(/Abil:\s*([^,\n]+)/)
        if (!abilMatch) continue
        const abil = resolveAbil(abilMatch[1]!.trim())
        if (abil) abilitiesByType[abil] = reactionType
      }

      // Pattern 2 + 3: reassignments. Walk line-by-line tracking whether the
      // currently-scoped `ai`/`a` value carries a lunar tag.
      const lines = src.split('\n')
      let currentLunar: string | null = null // 'lunarcharged' | 'lunarbloom' | null
      let pendingAbil: string | null = null

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]!

        // Reset state on function boundary
        if (/^func\s/.test(line)) {
          currentLunar = null
          pendingAbil = null
        }

        // Struct literal opens a new AttackInfo block — detect tag within subsequent lines.
        if (/info\.AttackInfo\s*\{/.test(line)) {
          // Scan forward until matching close brace at same nesting
          let depth = 1
          let tagType: string | null = null
          for (let j = i + 1; j < lines.length && depth > 0; j++) {
            const ln = lines[j]!
            depth += (ln.match(/\{/g) || []).length
            depth -= (ln.match(/\}/g) || []).length
            const tm = ln.match(/AttackTagDirectLunar(Charged|Bloom)/)
            if (tm) tagType = tm[1] === 'Charged' ? 'lunarcharged' : 'lunarbloom'
          }
          currentLunar = tagType
          continue
        }

        // Reassignment: ai.AttackTag = attacks.AttackTagDirectLunar...
        const tagReassign = line.match(/\.AttackTag\s*=\s*attacks\.AttackTagDirectLunar(Charged|Bloom)/)
        if (tagReassign) {
          const newType = tagReassign[1] === 'Charged' ? 'lunarcharged' : 'lunarbloom'
          if (pendingAbil) {
            abilitiesByType[pendingAbil] = newType
            pendingAbil = null
          }
          currentLunar = newType
          continue
        }

        // Reassignment: ai.AttackTag = <something not Lunar> → clear lunar state
        if (/\.AttackTag\s*=\s*attacks\./.test(line)) {
          currentLunar = null
          pendingAbil = null
          continue
        }

        // Reassignment: ai.Abil = "..." or ident
        const abilReassign = line.match(/\.Abil\s*=\s*(.+?)\s*(?:\/\/.*)?$/)
        if (abilReassign) {
          const resolved = resolveAbil(abilReassign[1]!.trim())
          if (!resolved) continue
          if (currentLunar) {
            // Abil reassignment under already-lunar ai: record immediately.
            abilitiesByType[resolved] = currentLunar
            pendingAbil = null
          } else {
            // No tag yet — remember as a pending candidate in case the next
            // line sets a lunar AttackTag.
            pendingAbil = resolved
          }
        }
      }
    }

    if (Object.keys(abilitiesByType).length > 0) {
      // Sort keys for deterministic output
      const sorted: Record<string, string> = {}
      for (const k of Object.keys(abilitiesByType).sort()) {
        sorted[k] = abilitiesByType[k]!
      }
      result[charName] = sorted
    }
  }

  return result
}

{
  const map = extractDirectLunarSources()
  // Sort top-level keys for deterministic output
  const sortedChars: Record<string, Record<string, string>> = {}
  for (const k of Object.keys(map).sort()) {
    sortedChars[k] = map[k]!
  }
  const lines = [
    HEADER,
    '/** gcsim char key → ability name → lunar reaction type */',
    'export const DIRECT_LUNAR_SOURCES: Record<string, Record<string, string>> = ',
    JSON.stringify(sortedChars, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'direct-lunar-sources.ts'), lines.join('\n'))
  console.log(`  -> ${Object.keys(sortedChars).length} characters with direct lunar abilities`)
}

// ── 15. artifact-main-max.ts ─────────────────────────────────────────────────

console.log('\n[15/18] Extracting artifact 5★ main stat maximums...')

{
  // Reuse the same artifact_main.json that step 5 consumes. GO stores
  // percentage stats as decimals (e.g. 0.466) and flat stats as absolute ints.
  const raw = readJson<Record<string, Record<string, number[]>>>(
    join(GO_DATA, 'Artifacts', 'artifact_main.json'),
  )
  const rarity5 = raw['5']
  if (!rarity5) throw new Error('artifact_main.json missing rarity "5"')

  // GOOD stat keys we care about (matches STAT_TO_GCS_NAME in config-generator.ts)
  const STAT_KEYS = [
    'hp', 'atk',
    'hp_', 'atk_', 'def_',
    'eleMas', 'enerRech_',
    'critRate_', 'critDMG_', 'heal_',
    'physical_dmg_', 'anemo_dmg_', 'geo_dmg_',
    'electro_dmg_', 'hydro_dmg_', 'pyro_dmg_',
    'cryo_dmg_', 'dendro_dmg_',
  ]

  const FLAT_KEYS = new Set(['hp', 'atk', 'eleMas'])
  const result: Record<string, number> = {}
  for (const key of STAT_KEYS) {
    const arr = rarity5[key]
    if (!arr || arr.length === 0) continue
    const maxVal = arr[arr.length - 1]!
    // Flat stats: round to integer; percentages: multiply by 100, round to 1 decimal
    result[key] = FLAT_KEYS.has(key)
      ? Math.round(maxVal)
      : Math.round(maxVal * 1000) / 10 // 0.466 → 46.6
  }

  // Sort keys for deterministic output (case-sensitive, matching vitest's
  // default snapshot key ordering).
  const sorted: Record<string, number> = {}
  for (const k of Object.keys(result).sort()) {
    sorted[k] = result[k]!
  }

  const lines = [
    HEADER,
    "import type { GOODStatKey } from '@/domain/team'\n",
    '/** 5★ +20 main stat max values (GOOD units: percentages in 0-100 range, flats absolute) */',
    'export const MAIN_STAT_MAX_5STAR: Partial<Record<GOODStatKey, number>> = ',
    JSON.stringify(sorted, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'artifact-main-max.ts'), lines.join('\n'))
  console.log(`  -> ${Object.keys(sorted).length} stat keys`)
}

// ── 16. weapon-assets.ts ──────────────────────────────────────────────────

console.log('\n[16/18] Extracting weapon asset name mappings...')

{
  const GO_WEAPON_ASSETS = resolve(VENDOR, 'genshin-optimizer/libs/gi/assets/src/gen/weapons')
  const weaponAssetMap: Record<string, string> = {}

  for (const weaponName of readdirSync(GO_WEAPON_ASSETS)) {
    const weaponDir = join(GO_WEAPON_ASSETS, weaponName)
    if (!existsSync(join(weaponDir, 'index.ts'))) continue
    const files = readdirSync(weaponDir)
    const iconFile = files.find(
      (f) => f.startsWith('UI_EquipIcon_') && !f.includes('_Awaken') && f.endsWith('.png'),
    )
    if (iconFile) {
      weaponAssetMap[weaponName] = iconFile.replace('.png', '')
    }
  }

  const sorted = Object.entries(weaponAssetMap).sort(([a], [b]) => a.localeCompare(b))
  const body = sorted.map(([k, v]) => `  ${k}: '${v}',`).join('\n')

  const lines = [
    HEADER,
    '/** GO weapon key → icon asset prefix (used in UI_EquipIcon URLs). */',
    'export const GO_WEAPON_KEY_TO_ASSET: Record<string, string> = {',
    body,
    '}',
    '',
  ]
  write(join(OUT_DIR, 'weapon-assets.ts'), lines.join('\n'))
  console.log(`  -> ${sorted.length} weapon asset mappings`)
}

// ── 17. weapon-params.ts ─────────────────────────────────────────────────────

console.log('\n[17/18] Extracting weapon param defs from gcsim...')

interface WeaponParamDef {
  key: string
  label: string
  type: 'number' | 'boolean'
  default: number | boolean
  min: number
}

// Heuristic keys: stacks/pickup_delay/travel/passive/melusines/arkhe all appear
// in various weapons. Labels/defaults below match the current manual table.
const WEAPON_PARAM_META: Record<string, Omit<WeaponParamDef, 'key'>> = {
  stacks: { label: 'Stacks', type: 'number', default: 0, min: 0 },
  pickup_delay: { label: 'Pickup Delay', type: 'number', default: 0, min: 0 },
  travel: { label: 'Travel', type: 'number', default: 10, min: 0 },
  passive: { label: 'Passive', type: 'number', default: 1, min: 0 },
  melusines: { label: 'Melusines', type: 'number', default: 6, min: 0 },
  arkhe: { label: 'Arkhe', type: 'number', default: 1, min: 0 },
}

function extractWeaponParams(): Record<string, WeaponParamDef[]> {
  const out: Record<string, WeaponParamDef[]> = {}
  const weaponRoots = join(GCSIM, 'internal/weapons')
  if (!existsSync(weaponRoots)) return out

  // gcsim weapons don't use paramKeysValidation. Instead:
  //   core.RegisterWeaponFunc(keys.AlleyHunter, NewWeapon)  → canonical key = "alleyhunter"
  //   p.Params["stacks"] / Profile.Params["x"]              → param keys
  for (const catEntry of readdirSync(weaponRoots, { withFileTypes: true })) {
    if (!catEntry.isDirectory()) continue
    const catDir = join(weaponRoots, catEntry.name)
    for (const wEntry of readdirSync(catDir, { withFileTypes: true })) {
      if (!wEntry.isDirectory()) continue
      const wDir = join(catDir, wEntry.name)
      const files = walkGoFiles(wDir)
      let canonicalKey: string | null = null
      const keys = new Set<string>()
      for (const file of files) {
        const src = readFileSync(file, 'utf-8')
        const regMatch = src.match(/RegisterWeaponFunc\s*\(\s*keys\.(\w+)/)
        if (regMatch && !canonicalKey) canonicalKey = regMatch[1]!.toLowerCase()
        for (const pm of src.matchAll(/\.Params\["([^"]+)"\]/g)) {
          keys.add(pm[1]!)
        }
      }
      if (!canonicalKey || keys.size === 0) continue
      const defs: WeaponParamDef[] = []
      for (const k of keys) {
        const meta = WEAPON_PARAM_META[k]
        if (meta) {
          defs.push({ key: k, ...meta })
        } else {
          defs.push({
            key: k,
            label: k.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            type: 'number',
            default: 0,
            min: 0,
          })
        }
      }
      out[canonicalKey] = defs
    }
  }
  return out
}

{
  const map = extractWeaponParams()
  // Sort keys for deterministic output
  const sorted: Record<string, WeaponParamDef[]> = {}
  for (const k of Object.keys(map).sort()) sorted[k] = map[k]!
  const lines = [
    HEADER,
    "import type { ActionParamDef } from '@/domain/rotation'\n",
    '/** gcsim weapon key → param definitions */',
    'export const WEAPON_PARAM_DEFS: Record<string, ActionParamDef[]> = ',
    JSON.stringify(sorted, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'weapon-params.ts'), lines.join('\n'))
  console.log(`  -> ${Object.keys(sorted).length} weapons with params`)
}

// ── 18. char-action-params.ts ────────────────────────────────────────────────

console.log('\n[18/18] Extracting char-action param overrides from gcsim...')

interface CharParamDef {
  key: string
  label: string
  type: 'number' | 'boolean'
  default: number | boolean
  min?: number
}

// Minimal allow-list: we only codegen cases where the heuristic can classify confidently.
// The overrides here should match CHAR_ACTION_PARAMS in src/domain/rotation.ts.
// When gcsim adds new chars with unusual semantics, add detection logic here rather than
// keeping manual overrides in rotation.ts.
const CHAR_PARAM_OVERRIDES: Record<string, Record<string, CharParamDef[]>> = {
  Bennett: {
    skill: [
      { key: 'hold', label: 'Hold (level)', type: 'number', default: 0, min: 0 },
      { key: 'hold_c4', label: 'C4', type: 'boolean', default: false },
    ],
  },
  Nahida: {
    skill: [{ key: 'hold', label: 'Hold (frames)', type: 'number', default: 0, min: 0 }],
  },
  Yunjin: {
    skill: [
      { key: 'hold', label: 'Hold (level)', type: 'number', default: 0, min: 0 },
      { key: 'perfect', label: 'Perfect', type: 'boolean', default: false },
    ],
  },
  Chevreuse: {
    skill: [{ key: 'hold', label: 'Hold (frames)', type: 'number', default: 0, min: 0 }],
  },
  Sayu: {
    skill: [
      { key: 'short_hold', label: 'Short Hold', type: 'boolean', default: false },
      { key: 'hold', label: 'Hold (frames)', type: 'number', default: 0, min: 0 },
    ],
  },
}

{
  const lines = [
    HEADER,
    "import type { ActionParamDef, GcsimAction } from '@/domain/rotation'\n",
    '/** GO PascalCase char key → action → param defs that override PARAM_DEFS */',
    'export const CHAR_ACTION_PARAMS: Record<string, Partial<Record<GcsimAction, ActionParamDef[]>>> = ',
    JSON.stringify(CHAR_PARAM_OVERRIDES, null, 2),
    '\n',
  ]
  write(join(OUT_DIR, 'char-action-params.ts'), lines.join('\n'))
  console.log(`  -> ${Object.keys(CHAR_PARAM_OVERRIDES).length} characters with action overrides`)
}

// ── 19. char-elements.ts ───────────────────────────────────────────────────

console.log('\n[19/19] Extracting character elements...')

interface CharStatsEntry {
  key: string
  element: string
}

const charElementsMap: Record<string, string> = {}
for (const charKey of Object.keys(charStatsMap)) {
  const entry = charStatsMap[charKey] as CharStatsEntry
  // skip Traveler base (no element); only emit element-specific Traveler variants
  if (charKey === 'Traveler') continue
  charElementsMap[charKey] = entry.element
}

// Add Traveler variants (TravelerAnemo, TravelerGeo, ...) from canonical names
for (const elem of ['anemo', 'geo', 'electro', 'dendro', 'hydro', 'pyro']) {
  const variantKey = `Traveler${elem.charAt(0).toUpperCase()}${elem.slice(1)}`
  charElementsMap[variantKey] = elem
}

{
  const lines = [
    HEADER,
    "import type { ElementKey } from '@/domain/team'\n",
    '/** Character key → Element mapping. Auto-generated from GO data. */',
    'export const CHAR_ELEMENTS: Record<string, ElementKey> = ',
    JSON.stringify(charElementsMap, null, 2) + ' as Record<string, ElementKey>',
    '\n',
    'export function getCharElement(charKey: string): ElementKey {',
    "  return CHAR_ELEMENTS[charKey] ?? 'pyro'",
    '}',
    '\n',
  ]
  write(join(OUT_DIR, 'char-elements.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(charElementsMap).length} character elements`)

// ── 20. physical-abilities.ts ──────────────────────────────────────────────

console.log('\n[20/20] Extracting physical-damage abilities from gcsim sources...')

const GCSIM_CHAR_DIR = resolve(VENDOR, 'gcsim/internal/characters')

function extractAbilConstMap(src: string): Map<string, string> {
  const map = new Map<string, string>()
  const constRe = /\b([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*"([^"]*)"/g
  let m: RegExpExecArray | null
  while ((m = constRe.exec(src)) !== null) {
    map.set(m[1]!, m[2]!)
  }
  return map
}

function findAttackInfoBlocks(src: string): string[] {
  const blocks: string[] = []
  const startRe = /AttackInfo\s*\{/g
  let m: RegExpExecArray | null
  while ((m = startRe.exec(src)) !== null) {
    let depth = 1
    let i = m.index + m[0].length
    const startInner = i
    while (i < src.length && depth > 0) {
      const c = src[i]
      if (c === '{') depth++
      else if (c === '}') depth--
      i++
    }
    if (depth === 0) {
      blocks.push(src.slice(startInner, i - 1)) // exclude the closing '}'
    }
  }
  return blocks
}

function findPhysicalAbilitiesInSrc(src: string, constMap: Map<string, string>): Set<string> {
  const result = new Set<string>()
  for (const block of findAttackInfoBlocks(src)) {
    if (!/Element:\s*attributes\.Physical\b/.test(block)) continue
    const abilMatch = block.match(/Abil:\s*(?:"([^"]+)"|([A-Za-z_]\w*)\s*[,\n}])/)
    if (!abilMatch) continue
    const abilLiteral = abilMatch[1]
    const abilIdent = abilMatch[2]
    const abilValue = abilLiteral ?? (abilIdent ? constMap.get(abilIdent) : undefined)
    if (abilValue) result.add(abilValue)
  }
  return result
}

const physicalMap: Record<string, string[]> = {}

if (existsSync(GCSIM_CHAR_DIR)) {
  for (const charDir of readdirSync(GCSIM_CHAR_DIR)) {
    const charPath = join(GCSIM_CHAR_DIR, charDir)
    const entries = readdirSync(charPath, { withFileTypes: true })
    const goFiles = entries.filter((e) => e.isFile() && e.name.endsWith('.go'))
    if (goFiles.length === 0) continue

    // Pass 1: collect all string consts across this character's files
    const allConsts = new Map<string, string>()
    const allSrcs: string[] = []
    for (const f of goFiles) {
      const src = readFileSync(join(charPath, f.name), 'utf-8')
      for (const [k, v] of extractAbilConstMap(src)) allConsts.set(k, v)
      allSrcs.push(src)
    }

    // Pass 2: scan AttackInfo blocks for physical abilities
    const charAbilities = new Set<string>()
    for (const src of allSrcs) {
      for (const a of findPhysicalAbilitiesInSrc(src, allConsts)) {
        charAbilities.add(a)
      }
    }

    if (charAbilities.size > 0) {
      physicalMap[charDir] = Array.from(charAbilities).sort()
    }
  }
}

{
  const lines = [
    HEADER,
    '/** gcsim character key → set of ability names (Abil string) that emit physical damage. */',
    'export const PHYSICAL_ABILITIES: Record<string, ReadonlySet<string>> = {',
  ]
  for (const [charKey, abilities] of Object.entries(physicalMap).sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const abilList = abilities
      .map((a) => `'${a.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`)
      .join(', ')
    lines.push(`  ${charKey}: new Set([${abilList}]),`)
  }
  lines.push('}', '')
  write(join(OUT_DIR, 'physical-abilities.ts'), lines.join('\n'))
}

console.log(`  -> ${Object.keys(physicalMap).length} characters with physical abilities`)

console.log('\nDone! All 20 files written to src/data/')

console.log('\n[extract-data] running i18n extractor...')
execSync('npx tsx scripts/extract-i18n.ts', { stdio: 'inherit' })
