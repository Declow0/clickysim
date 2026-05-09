/**
 * Runs the full lint chain. Pass `--fix` to auto-fix Biome + Stylelint issues.
 * Steps run sequentially; first failure aborts.
 */

import { spawnSync } from 'node:child_process'

const fix = process.argv.includes('--fix')

const steps: { name: string; cmd: string }[] = [
  { name: 'tsc', cmd: 'npx tsc --noEmit' },
  { name: 'biome', cmd: `npx biome check ${fix ? '--write ' : ''}src/` },
  { name: 'stylelint', cmd: `npx stylelint ${fix ? '--fix ' : ''}"src/**/*.css"` },
  { name: 'security', cmd: 'npx tsx scripts/lint-security.ts' },
]

for (const step of steps) {
  const result = spawnSync(step.cmd, { stdio: 'inherit', shell: true })
  if (result.status !== 0) {
    console.error(`\nlint: \`${step.name}\` failed`)
    process.exit(result.status ?? 1)
  }
}
