/**
 * Converts a GOOD-format JSON database into the localStorage keys that
 * Genshin Optimizer reads on startup. Designed to be called inside an
 * addInitScript in Playwright so the entries land before the page boots.
 */

interface Identified {
  id?: string
  key?: string
}

interface Database {
  format?: string
  version?: number
  dbVersion?: number
  source?: string
  characters?: Array<Identified & Record<string, unknown>>
  weapons?: Array<Identified & Record<string, unknown>>
  artifacts?: Array<Identified & Record<string, unknown>>
  teams?: Array<Identified & Record<string, unknown>>
  teamchars?: Array<Identified & Record<string, unknown>>
  builds?: Array<Identified & Record<string, unknown>>
}

function collect(
  prefix: string,
  items: Array<Identified & Record<string, unknown>> | undefined,
  idField: 'id' | 'key',
): Record<string, string> {
  const out: Record<string, string> = {}
  if (!items) return out
  for (const item of items) {
    const id = idField === 'id' ? item.id : item.key
    if (typeof id !== 'string' || id.length === 0) continue
    // Mirror go-reader.ts prefixKey: skip prefix if id already starts with it
    // (matches GO's localStorage convention where teams/weapons/artifacts
    // store their full prefixed id in the .id field, but characters use a
    // bare key like "Flins" that gets the char_ prefix at write time).
    const storageKey = id.startsWith(prefix) ? id : `${prefix}${id}`
    out[storageKey] = JSON.stringify(item)
  }
  return out
}

export function databaseToLocalStorageEntries(db: Database): Record<string, string> {
  // GO's DBLocalStorage reads version from `db_ver` (set by setDBVersion).
  // If unset, migrate() treats the DB as version 0 and replays every migration,
  // including the destructive v25 one that rebuilds loadoutData from a long-
  // removed teamCharIds field. Setting db_ver to the source DB's dbVersion
  // tells migrate() the data is already current — skipping all rebuilds.
  return {
    ...collect('char_', db.characters, 'key'),
    ...collect('weapon_', db.weapons, 'id'),
    ...collect('artifact_', db.artifacts, 'id'),
    ...collect('team_', db.teams, 'id'),
    ...collect('teamchar_', db.teamchars, 'id'),
    ...collect('build_', db.builds, 'id'),
    db_ver: String(db.dbVersion ?? 25),
    dbIndex: '1',
  }
}
