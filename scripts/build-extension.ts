import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import preact from '@preact/preset-vite'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { build } from 'vite'
import svgr from 'vite-plugin-svgr'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const isE2E = process.argv.includes('--e2e')
const OUT_DIR = isE2E ? 'dist-e2e' : 'dist'
const MODE = isE2E ? 'e2e' : 'production'

const ENTRIES: Array<{ name: string; input: string }> = [
  { name: 'content', input: 'src/infrastructure/content-script/index.ts' },
  { name: 'worker', input: 'src/infrastructure/service-worker/index.ts' },
  { name: 'offscreen', input: 'src/infrastructure/offscreen/offscreen.html' },
  { name: 'sim-worker', input: 'src/infrastructure/offscreen/sim-worker.ts' },
  { name: 'agg-worker', input: 'src/infrastructure/offscreen/agg-worker.ts' },
]

interface Manifest {
  name: string
  host_permissions: string[]
  content_scripts: Array<{ matches: string[]; js: string[]; run_at?: string }>
  [key: string]: unknown
}

// Assumes Vite copied public/manifest.json into OUT_DIR during the first build
// iteration (see `publicDir: i === 0 ? ... : false` below). Fails loudly if not.
function patchManifestForE2E(): void {
  const manifestPath = resolve(ROOT, OUT_DIR, 'manifest.json')
  if (!existsSync(manifestPath)) {
    throw new Error(`expected ${manifestPath} (Vite publicDir copy missing?)`)
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Manifest
  manifest.name = `${manifest.name} (E2E)`
  manifest.host_permissions = [...manifest.host_permissions, 'http://localhost:*/*']
  manifest.content_scripts = manifest.content_scripts.map((cs) => ({
    ...cs,
    matches: [...cs.matches, 'http://localhost:*/*'],
  }))
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  process.stdout.write(
    `[build] patched manifest for E2E (origin: localhost:*, name: "${manifest.name}")\n`,
  )
}

async function main() {
  for (let i = 0; i < ENTRIES.length; i++) {
    const entry = ENTRIES[i]
    if (!entry) continue
    process.stdout.write(`[build ${i + 1}/${ENTRIES.length}] ${entry.name}\n`)
    await build({
      root: ROOT,
      configFile: false,
      mode: MODE,
      plugins: [
        svgr({
          include: '**/*.svg?react',
          svgrOptions: { jsxRuntime: 'automatic' },
        }),
        preact(),
      ],
      resolve: { alias: { '@': resolve(ROOT, 'src') } },
      esbuild: { drop: isE2E ? [] : ['console', 'debugger'] },
      publicDir: i === 0 ? resolve(ROOT, 'public') : false,
      build: {
        outDir: resolve(ROOT, OUT_DIR),
        emptyOutDir: i === 0,
        target: 'esnext',
        minify: !isE2E,
        rolldownOptions: {
          input: { [entry.name]: resolve(ROOT, entry.input) },
          output: {
            entryFileNames: '[name].js',
            assetFileNames: 'assets/[name][extname]',
            minify: !isE2E ? { compress: { dropConsole: true, dropDebugger: true } } : false,
            // E2E builds inline all dynamic imports into the entry. Chrome MV3
            // content scripts can only load chunks declared in web_accessible_resources;
            // since we don't ship that field, the test-hook chunk would be unreachable.
            // Inlining avoids needing it. Production stays chunked (web-loaded normally).
            inlineDynamicImports: isE2E,
          },
        },
      },
    })
  }
  if (isE2E) patchManifestForE2E()
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`)
  process.exit(1)
})
