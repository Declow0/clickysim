import { build } from 'vite'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import preact from '@preact/preset-vite'
import svgr from 'vite-plugin-svgr'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')

const ENTRIES: Array<{ name: string; input: string }> = [
  { name: 'content', input: 'src/infrastructure/content-script/index.ts' },
  { name: 'worker', input: 'src/infrastructure/service-worker/index.ts' },
  { name: 'offscreen', input: 'src/infrastructure/offscreen/offscreen.html' },
  { name: 'sim-worker', input: 'src/infrastructure/offscreen/sim-worker.ts' },
  { name: 'agg-worker', input: 'src/infrastructure/offscreen/agg-worker.ts' },
]

async function main() {
  for (let i = 0; i < ENTRIES.length; i++) {
    const entry = ENTRIES[i]
    if (!entry) continue
    process.stdout.write(`[build ${i + 1}/${ENTRIES.length}] ${entry.name}\n`)
    await build({
      root: ROOT,
      configFile: false,
      plugins: [
        svgr({
          include: '**/*.svg?react',
          svgrOptions: { jsxRuntime: 'automatic' },
        }),
        preact(),
      ],
      resolve: { alias: { '@': resolve(ROOT, 'src') } },
      esbuild: { drop: ['console', 'debugger'] },
      publicDir: i === 0 ? resolve(ROOT, 'public') : false,
      build: {
        outDir: resolve(ROOT, 'dist'),
        emptyOutDir: i === 0,
        target: 'esnext',
        minify: true,
        rolldownOptions: {
          input: { [entry.name]: resolve(ROOT, entry.input) },
          output: {
            entryFileNames: '[name].js',
            assetFileNames: 'assets/[name][extname]',
            minify: { compress: { dropConsole: true, dropDebugger: true } },
          },
        },
      },
    })
  }
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.stack ?? err.message : String(err)}\n`)
  process.exit(1)
})
