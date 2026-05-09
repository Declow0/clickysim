import type {
  DamageTypeKey,
  ElementKey,
  GOODArtifact,
  GOODBuild,
  GOODCharacter,
  GOODTeam,
  GOODTeamChar,
  GOODWeapon,
} from '@/domain/team'

export class GOReader {
  constructor(private storage: Storage = localStorage) {}

  readTeam(id: string): GOODTeam | null {
    return this.readJSON<GOODTeam>(this.prefixKey('team_', id))
  }

  readTeamChar(id: string): GOODTeamChar | null {
    return this.readJSON<GOODTeamChar>(this.prefixKey('teamchar_', id))
  }

  readCharacter(key: string): GOODCharacter | null {
    return this.readJSON<GOODCharacter>(this.prefixKey('char_', key))
  }

  readArtifact(id: string): GOODArtifact | null {
    return this.readJSON<GOODArtifact>(this.prefixKey('artifact_', id))
  }

  readWeapon(id: string): GOODWeapon | null {
    return this.readJSON<GOODWeapon>(this.prefixKey('weapon_', id))
  }

  readBuild(id: string): GOODBuild | null {
    return this.readJSON<GOODBuild>(this.prefixKey('build_', id))
  }

  /** Add prefix only if the id doesn't already start with it */
  private prefixKey(prefix: string, id: string): string {
    return id.startsWith(prefix) ? id : `${prefix}${id}`
  }

  readArtifactsForCharacter(charKey: string): GOODArtifact[] {
    const results: GOODArtifact[] = []
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i)
      if (!key?.startsWith('artifact_')) continue
      const art = this.readJSON<GOODArtifact>(key)
      if (art && art.location === charKey) results.push(art)
    }
    return results
  }

  readWeaponForCharacter(charKey: string): GOODWeapon | null {
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i)
      if (!key?.startsWith('weapon_')) continue
      const wpn = this.readJSON<GOODWeapon>(key)
      if (wpn && wpn.location === charKey) return wpn
    }
    return null
  }

  getDBIndex(): number {
    const raw = this.storage.getItem('dbIndex')
    return raw ? parseInt(raw, 10) : 1
  }

  /** GO element keys that have enemy resistance overrides (e.g. "pyro_enemyRes_") */
  private static readonly ENEMY_RES_ELEMENTS: ElementKey[] = [
    'anemo',
    'geo',
    'electro',
    'hydro',
    'pyro',
    'cryo',
    'dendro',
  ]

  /**
   * Read enemy configuration from a team's `enemyOverride` field.
   * GO stores per-damage-type resistance as percentages (10 = 10%, Number.MAX_VALUE = immune).
   * Returns level, per-damage-type resistance (as decimals: 0.1 = 10%), and immunity overrides.
   * Physical and elemental are treated symmetrically: MAX_VALUE → immunity, anything else → resistance.
   */
  readEnemyConfig(teamId: string): {
    level: number
    resistance: Record<string, number>
    immunities: Partial<Record<DamageTypeKey, boolean>>
  } | null {
    const team = this.readTeam(teamId)
    if (!team?.enemyOverride) return null

    const eo = team.enemyOverride
    const level = eo.enemyLevel ?? 100

    const resistance: Record<string, number> = {}
    const immunities: Partial<Record<DamageTypeKey, boolean>> = {}

    const damageTypes: DamageTypeKey[] = [...GOReader.ENEMY_RES_ELEMENTS, 'physical']
    for (const dt of damageTypes) {
      const val = eo[`${dt}_enemyRes_`]
      if (val === undefined) continue
      if (val === Number.MAX_VALUE) {
        immunities[dt] = true
      } else {
        resistance[dt] = val / 100 // GO stores 10 for 10%, gcsim needs 0.1
      }
    }

    return { level, resistance, immunities }
  }

  private readJSON<T>(key: string): T | null {
    const raw = this.storage.getItem(key)
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  }
}
