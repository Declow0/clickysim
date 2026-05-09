import { type BrowserContext, chromium, type Page, test as base } from '@playwright/test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '../..')
const EXT_PATH = resolve(ROOT, 'dist-e2e')

interface ExtensionFixtures {
  extensionContext: BrowserContext
  extensionPage: Page
}

export const test = base.extend<ExtensionFixtures>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright fixture pattern requires the destructure
  extensionContext: async ({}, use) => {
    const headless = process.env.HEADED !== '1'
    // MV3 service workers only run under Chrome's "new" headless mode. Passing
    // Playwright's `headless: true` injects `--headless=old`, which silently
    // swallows the extension worker; instead keep Playwright "headed" and
    // hand-pass `--headless=new` ourselves.
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        ...(headless ? ['--headless=new'] : []),
        `--disable-extensions-except=${EXT_PATH}`,
        `--load-extension=${EXT_PATH}`,
        '--no-sandbox',
      ],
    })
    let [worker] = context.serviceWorkers()
    if (!worker) {
      worker = await context.waitForEvent('serviceworker', { timeout: 30_000 })
    }
    await use(context)
    await context.close()
  },

  extensionPage: async ({ extensionContext }, use) => {
    const page = extensionContext.pages()[0] ?? (await extensionContext.newPage())
    page.on('console', (msg) => {
      if (msg.text().includes('[clickysim-e2e]')) {
        process.stdout.write(`[page] ${msg.text()}\n`)
      }
    })
    await use(page)
  },
})

export const expect = test.expect
