import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import yaml from 'js-yaml'
import type { EnemyConfig, RotationEntry, SimOptions } from '../../../src/domain/rotation'
import { expect, test } from '../fixtures'
import { compareScenarioResult, type Expected } from '../lib/assert-result'
import { buildActualSnapshot } from '../lib/build-snapshot'
import { databaseToLocalStorageEntries } from '../lib/load-db'
import { runScenarioOnPage } from '../lib/run-scenario'
import { summaryHtml } from '../lib/summary-html'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = resolve(__dirname, '../data')
const DB_DIR = resolve(DATA_DIR, 'db')
const SCENARIOS_DIR = resolve(DATA_DIR, 'scenarios')
const EXPECTED_DIR = resolve(DATA_DIR, 'expected')

interface Scenario {
  teamId: string
  team: string[]
  rotation: RotationEntry[]
  simOptions: SimOptions
  enemyConfig: EnemyConfig
  weaponParams: Record<string, Record<string, number>>
  tolerance: number
  numericThreshold: number
}

const YAML_DUMP = { lineWidth: 120, noRefs: true, quotingType: '"' as const }

const scenarioFiles = readdirSync(SCENARIOS_DIR)
  .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
  .sort()

if (scenarioFiles.length === 0) {
  throw new Error(`no scenarios discovered in ${SCENARIOS_DIR}`)
}

for (const file of scenarioFiles) {
  const name = basename(file, '.yaml').replace(/\.yml$/, '')
  const scenarioPath = resolve(SCENARIOS_DIR, file)
  const dbPath = resolve(DB_DIR, `${name}.json`)
  const expectedPath = resolve(EXPECTED_DIR, `${name}.yaml`)

  test(name, async ({ extensionPage }, testInfo) => {
    test.setTimeout(180_000)

    const scenario = yaml.load(readFileSync(scenarioPath, 'utf8')) as Scenario
    const expected = existsSync(expectedPath)
      ? (yaml.load(readFileSync(expectedPath, 'utf8')) as Expected)
      : null

    await test.step('seed GO database into localStorage', async () => {
      if (!existsSync(dbPath)) {
        throw new Error(`DB file missing: ${dbPath}`)
      }
      const dbJson = JSON.parse(readFileSync(dbPath, 'utf8'))
      const entries = databaseToLocalStorageEntries(dbJson)
      await extensionPage.addInitScript((entries) => {
        for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v as string)
      }, entries)
    })

    await test.step('navigate to team and wait for content-script ready', async () => {
      await extensionPage.goto(`/#/teams/${scenario.teamId}`, { waitUntil: 'domcontentloaded' })
      await expect(extensionPage.locator('html[data-clickysim-ready="true"]')).toBeVisible({
        timeout: 15_000,
      })
    })

    await testInfo.attach('scenario-input.json', {
      contentType: 'application/json',
      body: JSON.stringify(
        {
          teamId: scenario.teamId,
          team: scenario.team,
          rotation: scenario.rotation,
          simOptions: scenario.simOptions,
          enemyConfig: scenario.enemyConfig,
          weaponParams: scenario.weaponParams,
        },
        null,
        2,
      ),
    })

    const result = await test.step('run gcsim simulation through test hook', () =>
      runScenarioOnPage(
        extensionPage,
        {
          teamId: scenario.teamId,
          rotation: scenario.rotation,
          simOptions: scenario.simOptions,
          enemyConfig: scenario.enemyConfig,
          weaponParams: scenario.weaponParams,
        },
        120_000,
      ))

    if (!result.ok) {
      await testInfo.attach('scenario-error.txt', {
        contentType: 'text/plain',
        body: result.error,
      })
      process.stdout.write(`[diag] scenario error: ${result.error}\n`)
      throw new Error(`scenario failed: ${result.error}`)
    }

    const actual = buildActualSnapshot(result.data, scenario.simOptions)

    await testInfo.attach('gcsim-config.txt', {
      contentType: 'text/plain',
      body: actual.gcsimConfig,
    })
    await testInfo.attach('actual-snapshot.json', {
      contentType: 'application/json',
      body: JSON.stringify(actual, null, 2),
    })
    if (expected) {
      await testInfo.attach('expected-snapshot.json', {
        contentType: 'application/json',
        body: JSON.stringify(expected, null, 2),
      })
    }
    await testInfo.attach('summary.html', {
      contentType: 'text/html',
      body: summaryHtml(name, actual, expected, {
        team: scenario.team,
        tolerance: scenario.tolerance,
        numericThreshold: scenario.numericThreshold,
      }),
    })

    const updateSnapshots = process.argv.includes('--update-snapshots')
    if (updateSnapshots || expected === null) {
      writeFileSync(expectedPath, yaml.dump(actual, YAML_DUMP))
      process.stdout.write(`[scenario] wrote expected → ${expectedPath}\n`)
      return
    }

    const issues = await test.step('compare against golden snapshot', async () =>
      compareScenarioResult(actual, expected, {
        tolerance: scenario.tolerance,
        numericThreshold: scenario.numericThreshold,
      }))

    if (issues.length > 0) {
      await testInfo.attach('issues.txt', {
        contentType: 'text/plain',
        body: issues.join('\n'),
      })
      throw new Error(`Scenario assertions failed:\n  - ${issues.join('\n  - ')}`)
    }
  })
}
