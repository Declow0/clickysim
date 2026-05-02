import { defineConfig } from '@playwright/test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../..')
const PORT = 5179

const allureReporter: ['allure-playwright', Record<string, unknown>] = [
  'allure-playwright',
  {
    detail: true,
    suiteTitle: false,
    resultsDir: resolve(ROOT, 'allure-results'),
    environmentInfo: {
      node: process.version,
      platform: process.platform,
      ci: process.env.CI ? 'true' : 'false',
    },
  },
]

export default defineConfig({
  testDir: './scenarios',
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI
    ? [['github'], ['list'], allureReporter]
    : [['list'], allureReporter],
  globalSetup: './setup/global-setup.ts',
  webServer: {
    command: 'npx tsx tests/e2e/setup/serve-go.ts',
    url: `http://localhost:${PORT}/`,
    timeout: 30_000,
    reuseExistingServer: !process.env.CI,
    cwd: ROOT,
  },
  use: {
    baseURL: `http://localhost:${PORT}`,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
  },
  timeout: 60_000,
})
