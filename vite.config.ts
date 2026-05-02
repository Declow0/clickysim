import preact from '@preact/preset-vite'
import { resolve } from 'path'
import { defineConfig } from 'vite'
import svgr from 'vite-plugin-svgr'

// Note: the production build is driven by scripts/build-extension.ts, which
// runs one Vite build per entry so Chrome extension bundles stay self-contained
// (no shared chunk imports). This config is used for `vite build --watch` and
// vitest.
export default defineConfig({
  plugins: [
    svgr({
      include: '**/*.svg?react',
      svgrOptions: {
        jsxRuntime: 'automatic',
      },
    }),
    preact(),
  ],
  resolve: {
    alias: { '@': resolve(__dirname, 'src') },
  },
  test: {
    globals: true,
    exclude: ['vendor/**', 'node_modules/**', 'tests/e2e/scenarios/**'],
    coverage: {
      include: [
        'src/domain/**',
        'src/shared/**',
        'src/features/rotation/preset-storage.ts',
        'src/features/team/go-reader.ts',
        'src/features/team/asset-resolver.ts',
        'src/infrastructure/offscreen/aggregator.ts',
        'src/infrastructure/i18n/**',
        'src/infrastructure/service-worker/index.ts',
      ],
      exclude: ['src/**/__tests__/**'],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        content: resolve(__dirname, 'src/infrastructure/content-script/index.ts'),
        worker: resolve(__dirname, 'src/infrastructure/service-worker/index.ts'),
        offscreen: resolve(__dirname, 'src/infrastructure/offscreen/offscreen.html'),
        'sim-worker': resolve(__dirname, 'src/infrastructure/offscreen/sim-worker.ts'),
        'agg-worker': resolve(__dirname, 'src/infrastructure/offscreen/agg-worker.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
    target: 'esnext',
    minify: true,
  },
  publicDir: 'public',
})
