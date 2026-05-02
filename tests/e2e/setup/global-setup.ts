/**
 * Playwright globalSetup — runs once before any test.
 * Ensures GO is built and the e2e extension build is fresh.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildGoIfNeeded } from './build-go'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../../..')
const DIST_E2E = resolve(ROOT, 'dist-e2e')

function run(cmd: string, args: string[]): void {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: true, cwd: ROOT })
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed`)
}

export default async function globalSetup(): Promise<void> {
  process.stdout.write('[global-setup] ensuring GO build...\n')
  buildGoIfNeeded()

  if (!existsSync(resolve(DIST_E2E, 'manifest.json'))) {
    process.stdout.write('[global-setup] building e2e extension...\n')
    run('npm', ['run', 'build:e2e'])
  } else {
    process.stdout.write('[global-setup] e2e extension already built\n')
  }
}
