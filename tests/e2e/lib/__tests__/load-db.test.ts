import { describe, expect, it } from 'vitest'
import { databaseToLocalStorageEntries } from '../load-db'

const sampleDb = {
  format: 'GOOD',
  version: 3,
  dbVersion: 25,
  source: 'Genshin Optimizer',
  characters: [
    {
      key: 'Flins',
      level: 90,
      ascension: 6,
      talent: { auto: 1, skill: 10, burst: 10 },
      constellation: 6,
      id: 'Flins',
    },
  ],
  weapons: [
    {
      key: 'BloodsoakedRuins',
      level: 90,
      ascension: 6,
      refinement: 2,
      location: 'Flins',
      lock: false,
      id: 'weapon_1',
    },
  ],
  artifacts: [],
  teams: [
    {
      name: 'Test Team',
      id: 'team_1700000000000',
      loadoutData: [{ teamCharId: 'tc_1' }],
    },
  ],
  teamchars: [{ key: 'Flins', id: 'tc_1', buildType: 'equipped', buildId: '' }],
  builds: [],
}

describe('databaseToLocalStorageEntries', () => {
  it('returns localStorage keys that mirror GO conventions (no double-prefixing)', () => {
    const entries = databaseToLocalStorageEntries(sampleDb)
    expect(entries).toHaveProperty('char_Flins')
    expect(entries).toHaveProperty('weapon_1') // id was "weapon_1", not double-prefixed
    expect(entries).toHaveProperty('team_1700000000000') // id was "team_1700000000000"
    expect(entries).toHaveProperty('teamchar_tc_1') // id was "tc_1", needs prefix
  })

  it('sets db_ver and dbIndex so GO does not re-run destructive migrations', () => {
    const entries = databaseToLocalStorageEntries(sampleDb)
    expect(entries.db_ver).toBe('25')
    expect(entries.dbIndex).toBe('1')
  })

  it('values are JSON-serialised strings of the corresponding records', () => {
    const entries = databaseToLocalStorageEntries(sampleDb)
    expect(JSON.parse(entries.char_Flins!).key).toBe('Flins')
    expect(JSON.parse(entries.team_1700000000000!).name).toBe('Test Team')
  })

  it('skips collections that are absent', () => {
    const entries = databaseToLocalStorageEntries({
      ...sampleDb,
      teams: undefined,
      teamchars: undefined,
    } as unknown as Parameters<typeof databaseToLocalStorageEntries>[0])
    expect(entries).not.toHaveProperty('team_1700000000000')
    expect(entries).not.toHaveProperty('teamchar_tc_1')
  })
})
