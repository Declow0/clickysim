/** GOOD format types — mirrored from Genshin Optimizer */

export type ArtifactSlotKey = 'flower' | 'plume' | 'sands' | 'goblet' | 'circlet'

export type GOODStatKey =
  | 'hp'
  | 'hp_'
  | 'atk'
  | 'atk_'
  | 'def'
  | 'def_'
  | 'eleMas'
  | 'enerRech_'
  | 'critRate_'
  | 'critDMG_'
  | 'heal_'
  | 'physical_dmg_'
  | 'anemo_dmg_'
  | 'geo_dmg_'
  | 'electro_dmg_'
  | 'hydro_dmg_'
  | 'pyro_dmg_'
  | 'cryo_dmg_'
  | 'dendro_dmg_'

export type ElementKey = 'anemo' | 'geo' | 'electro' | 'hydro' | 'pyro' | 'cryo' | 'dendro'

/** Damage type used in enemy resistance/immunity overrides — elements + physical. */
export type DamageTypeKey = ElementKey | 'physical'

export interface GOODCharacter {
  key: string
  level: number
  constellation: number
  ascension: number
  talent: { auto: number; skill: number; burst: number }
}

export interface GOODArtifact {
  setKey: string
  slotKey: ArtifactSlotKey
  level: number
  rarity: number
  mainStatKey: GOODStatKey
  location: string
  lock: boolean
  substats: Array<{ key: GOODStatKey; value: number }>
}

export interface GOODWeapon {
  key: string
  level: number
  ascension: number
  refinement: number
  location: string
  lock: boolean
}

export type BuildTypeKey = 'equipped' | 'real' | 'tc'

export interface LoadoutDatum {
  teamCharId: string
  buildType: BuildTypeKey
  buildId: string
  buildTcId: string
}

export interface GOODTeam {
  name: string
  description: string
  enemyOverride?: Partial<Record<string, number>>
  loadoutData: Array<LoadoutDatum | undefined>
}

export interface GOODTeamChar {
  key: string
  buildIds: string[]
  buildTcIds: string[]
}

export interface GOODBuild {
  name: string
  description: string
  weaponId: string
  artifactIds: Partial<Record<ArtifactSlotKey, string>>
}

export interface TeamData {
  teamId: string
  name: string
  characters: TeamCharacterData[]
}

export interface TeamCharacterData {
  key: string
  element: ElementKey
  rarity: number
  level: number
  constellation: number
  ascension: number
  talent: { auto: number; skill: number; burst: number }
  weapon: { key: string; level: number; ascension: number; refinement: number }
  artifacts: GOODArtifact[]
  avatarUrl: string
}
