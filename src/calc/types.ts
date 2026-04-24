export interface CharStatData {
  key: string
  element: string
  weaponType: string
  rarity: number
  lvlCurves: Array<{ key: string; base: number; curve: string }>
  ascensionBonus: Record<string, number[]>
}

export interface TalentData {
  auto: number[][]
  skill: number[][]
  burst: number[][]
  [key: string]: number[][] | (number | string | number[])[]
}

export interface WeaponStatData {
  key: string
  weaponType: string
  rarity: number
  mainStat: { type?: string; base: number; curve: string }
  subStat?: { type?: string; base: number; curve: string }
  ascensionBonus: Record<string, number[]>
  refinementBonus: Record<string, number[]>
}
