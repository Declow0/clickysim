/**
 * Builds Genshin Optimizer's frontend from the vendor/ submodule, cached by
 * the submodule's HEAD SHA. Idempotent: skips if cache stamp matches.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../../..')
export const GO_DIR = resolve(ROOT, 'vendor/genshin-optimizer')
export const GO_DIST = resolve(GO_DIR, 'dist/apps/frontend')
const CACHE_DIR = resolve(ROOT, 'tests/e2e/.cache')
const STAMP = resolve(CACHE_DIR, 'go-build.sha')

function getSubmoduleSha(): string {
  const r = spawnSync('git', ['-C', GO_DIR, 'rev-parse', 'HEAD'], { encoding: 'utf8' })
  if (r.status !== 0) throw new Error(`git rev-parse failed: ${r.stderr}`)
  return r.stdout.trim()
}

function readStamp(): string | null {
  try {
    return readFileSync(STAMP, 'utf8').trim()
  } catch {
    return null
  }
}

function writeStamp(sha: string): void {
  mkdirSync(CACHE_DIR, { recursive: true })
  writeFileSync(STAMP, `${sha}\n`)
}

function ensureGoDeps(): void {
  if (existsSync(resolve(GO_DIR, 'node_modules'))) return
  process.stdout.write('[build-go] installing GO dependencies (yarn install)...\n')
  const r = spawnSync('yarn', ['install', '--frozen-lockfile'], {
    cwd: GO_DIR,
    stdio: 'inherit',
    shell: true,
  })
  if (r.status !== 0) throw new Error(`yarn install failed (exit ${r.status})`)
}

export function buildGoIfNeeded(): void {
  const sha = getSubmoduleSha()
  if (existsSync(GO_DIST) && readStamp() === sha) {
    process.stdout.write(`[build-go] cache hit (sha=${sha.slice(0, 8)})\n`)
    return
  }
  ensureGoDeps()
  process.stdout.write(`[build-go] building (sha=${sha.slice(0, 8)})...\n`)
  const r = spawnSync('yarn', ['nx', 'build', 'frontend'], {
    cwd: GO_DIR,
    stdio: 'inherit',
    shell: true,
  })
  if (r.status !== 0) throw new Error(`yarn nx build frontend failed (exit ${r.status})`)
  if (!existsSync(GO_DIST)) {
    throw new Error(`expected ${GO_DIST} after build, not found`)
  }
  writeStamp(sha)
  process.stdout.write('[build-go] done\n')
}

// Entry-point check that works on Windows + POSIX.
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  buildGoIfNeeded()
}
