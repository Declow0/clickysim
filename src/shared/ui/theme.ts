const colors = {
  bgBody: '#0C1020',
  contentDark: '#172032',
  contentNormal: '#1b263b',
  contentLight: '#2a364d',
  brand500: '#324599',
  primary: '#1e78c8',
  success: '#46a046',
  warning: '#ffc107',
  error: '#c83c3c',
  textPrimary: 'rgba(255,255,255,0.9)',
  textSecondary: 'rgba(255,255,255,0.55)',
  textDisabled: 'rgba(255,255,255,0.3)',
  divider: 'rgba(255,255,255,0.08)',
  borderCard: 'rgba(200,200,200,0.08)',
  pyro: '#FF3C32',
  hydro: '#5680ff',
  cryo: '#77a2e6',
  electro: '#b25dcd',
  anemo: '#61dbbb',
  geo: '#f8ba4e',
  dendro: '#a5c83b',
  physical: '#aaaaaa',
  omni: '#ffffff',
  vaporize: '#ffcb65',
  melt: '#ffcb65',
  spread: '#3bc8a7',
  aggravate: '#3ba0c8',
  overloaded: '#ff7e9a',
  superconduct: '#b7b1ff',
  electrocharged: '#e299fd',
  lunarcharged: '#ecb8ff',
  swirl: '#66ffcb',
  burning: '#bf2818',
  crystallize: '#f8ba4e',
  bloom: '#47c83b',
  burgeon: '#c8b33b',
  hyperbloom: '#3b8dc8',
  lunarbloom: '#c8efc4',
  lunarcrystallize: '#fff2ba',
  rarity5a: '#695453',
  rarity5b: '#e6ac54',
  rarity4a: '#595482',
  rarity4b: '#b886ca',
} as const

const elementColors: Record<string, string> = {
  pyro: colors.pyro,
  hydro: colors.hydro,
  cryo: colors.cryo,
  electro: colors.electro,
  anemo: colors.anemo,
  geo: colors.geo,
  dendro: colors.dendro,
  physical: colors.physical,
  omni: colors.omni,
}

export function getElementColor(element: string): string {
  return elementColors[element] ?? colors.physical
}

const reactionColors: Record<string, string> = {
  vaporize: colors.vaporize,
  melt: colors.melt,
  spread: colors.spread,
  aggravate: colors.aggravate,
  overloaded: colors.overloaded,
  superconduct: colors.superconduct,
  electrocharged: colors.electrocharged,
  lunarcharged: colors.lunarcharged,
  shattered: colors.physical,
  swirl: colors.swirl,
  burning: colors.burning,
  crystallize: colors.crystallize,
  bloom: colors.bloom,
  burgeon: colors.burgeon,
  hyperbloom: colors.hyperbloom,
  lunarbloom: colors.lunarbloom,
  lunarcrystallize: colors.lunarcrystallize,
}

export function getReactionColor(reaction: string): string {
  return reactionColors[reaction] ?? colors.textSecondary
}

/** Per-type lunar gradient colors: [lightBottom, darkTop] */
const LUNAR_GRADIENTS: Record<string, [string, string]> = {
  lunarcharged: ['#dcc8f0', '#9060c0'],
  lunarbloom: ['#c8f0c0', '#48c030'],
  lunarcrystallize: ['#f0e8c8', '#c89820'],
}

export function getLunarGradient(reaction: string): string {
  const pair = LUNAR_GRADIENTS[reaction]
  if (!pair) return getReactionColor(reaction)
  return `linear-gradient(to top, ${pair[0]}, ${pair[1]})`
}
