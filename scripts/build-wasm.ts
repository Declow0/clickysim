import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { constants as zlibConstants, gzipSync } from 'node:zlib'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const wasmSrcDir = join(projectRoot, 'vendor/gcsim/cmd/wasm')
const outDir = join(projectRoot, 'public/assets')
const tmpWasm = join(outDir, 'gcsim.wasm.raw')
const outGz = join(outDir, 'gcsim.wasm.gz')
const legacyWasm = join(outDir, 'gcsim.wasm')
const outWasmExec = join(outDir, 'wasm_exec.js')

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`

function requireGo(): string {
  const res = spawnSync('go', ['env', 'GOROOT'], { encoding: 'utf8' })
  if (res.error || res.status !== 0) {
    console.error('ERROR: Go is not installed or not in PATH.')
    console.error('Install Go from https://go.dev/dl/')
    process.exit(1)
  }
  return res.stdout.trim()
}

function copyWasmExec(goRoot: string): void {
  const candidates = [
    join(goRoot, 'lib/wasm/wasm_exec.js'), // Go 1.24+
    join(goRoot, 'misc/wasm/wasm_exec.js'), // Go 1.20–1.23
  ]
  const src = candidates.find(existsSync)
  if (!src) {
    console.error(`ERROR: wasm_exec.js not found in ${goRoot} (lib/wasm or misc/wasm)`)
    process.exit(1)
  }
  copyFileSync(src, outWasmExec)
  console.log(`  Copied wasm_exec.js from ${src}`)
}

function buildWasm(): void {
  const args = [
    'build',
    '-trimpath',
    '-buildvcs=false',
    '-ldflags=-s -w',
    '-o',
    tmpWasm,
  ]
  console.log(`  go ${args.join(' ')}`)
  const res = spawnSync('go', args, {
    cwd: wasmSrcDir,
    stdio: 'inherit',
    env: { ...process.env, GOOS: 'js', GOARCH: 'wasm' },
  })
  if (res.status !== 0) {
    console.error('ERROR: go build failed')
    process.exit(1)
  }
}

function compressWasm(): void {
  const before = statSync(tmpWasm).size
  console.log('  Gzipping with Z_BEST_COMPRESSION...')
  const raw = readFileSync(tmpWasm)
  const gz = gzipSync(raw, { level: zlibConstants.Z_BEST_COMPRESSION })
  writeFileSync(outGz, gz)
  unlinkSync(tmpWasm)
  if (existsSync(legacyWasm)) unlinkSync(legacyWasm)
  const after = statSync(outGz).size
  const pct = ((1 - after / before) * 100).toFixed(1)
  console.log(`  gzip -9: ${mb(before)} → ${mb(after)} (-${pct}%)`)
}

console.log('Building gcsim WASM...')
mkdirSync(outDir, { recursive: true })

const goRoot = requireGo()
copyWasmExec(goRoot)
buildWasm()
compressWasm()
console.log(`Done: ${outGz}`)
