/**
 * Production build pipeline. Cross-platform replacement for production.sh / .bat.
 *
 *   submodules → extract-data → WASM → lint → test → build
 *
 * The post-build "dist is console-silent" grep is dropped: Biome's noConsole rule
 * (suspicious.noConsole: "error") already blocks console.* in source.
 */

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

function run(cmd: string): void {
  const result = spawnSync(cmd, { stdio: 'inherit', shell: true })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

function fail(message: string): never {
  console.error(`ERROR: ${message}`)
  process.exit(1)
}

function step(n: number, total: number, title: string): void {
  console.log(`\n[${n}/${total}] ${title}`)
}

const TOTAL = 6

console.log('=== Production Build ===')

// 1. Submodules
step(1, TOTAL, 'Checking git submodules...')
if (!existsSync('vendor/gcsim/.git')) {
  console.log('  Initializing submodules (shallow clone)...')
  run('git submodule update --init --depth 1')
} else {
  console.log('  Submodules already initialized.')
}
if (!existsSync('vendor/gcsim/cmd')) {
  fail('vendor/gcsim is missing or incomplete. Run: git submodule update --init --depth 1')
}
if (!existsSync('vendor/genshin-optimizer/libs')) {
  fail(
    'vendor/genshin-optimizer is missing or incomplete. Run: git submodule update --init --depth 1',
  )
}

// 2. Extract data
step(2, TOTAL, 'Extracting game data...')
run('npm run extract-data')

// 3. WASM (with Go version check)
step(3, TOTAL, 'Building gcsim WASM...')
const goCheck = spawnSync('go version', { encoding: 'utf8', shell: true })
if (goCheck.status !== 0) {
  fail("Go is not installed. Install Go 1.25+ from https://go.dev/dl/ and ensure 'go' is in PATH.")
}
const goVer = goCheck.stdout.split(/\s+/)[2] ?? ''
console.log(`  Go version: ${goVer}`)
const m = goVer.match(/^go(\d+)\.(\d+)/)
if (!m) fail(`Could not parse Go version: ${goVer}`)
const [major, minor] = [parseInt(m[1]!, 10), parseInt(m[2]!, 10)]
if (major < 1 || (major === 1 && minor < 25)) fail(`Go 1.25+ required, found ${goVer}`)
run('npm run build-wasm')

// 4. Lint
step(4, TOTAL, 'Running linter...')
run('npm run lint')

// 5. Test
step(5, TOTAL, 'Running tests...')
run('npm test')

// 6. Build
step(6, TOTAL, 'Creating production build...')
run('npm run build')

console.log('\n=== Production build complete! ===')
console.log('Output: dist/')
