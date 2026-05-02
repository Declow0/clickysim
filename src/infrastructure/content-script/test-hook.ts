/**
 * E2E test hook — accepts rotation+team+options via postMessage, runs the
 * full extension pipeline, and posts back the gcsim config + adapted breakdown.
 *
 * Gated by import.meta.env.MODE === 'e2e' at the call site (in content-script/index.ts).
 * The handler logic itself is in the production layer (no test-only forks of
 * generation / adaptation) so e2e tests exercise the same code paths as users.
 */

import type { EnemyConfig, RotationEntry, SimOptions } from '@/domain/rotation'
import { findFirstStep } from '@/domain/rotation'
import { charKeyToGcsim, generateFullConfig } from '@/domain/simulation/config-generator'
import { adaptGcsimResult } from '@/domain/simulation/result-adapter'
import type { DpsBreakdownEntry, GcsimRawResult, GcsimRawStats } from '@/domain/simulation/types'
import type { TeamData } from '@/domain/team'
import type { GOReader } from '@/features/team/go-reader'

export interface TestRunPayload {
  teamId: string
  rotation: RotationEntry[]
  simOptions: SimOptions
  enemyConfig: EnemyConfig
  weaponParams?: Record<string, Record<string, number>>
}

export interface TestRunResultData {
  gcsimConfig: string
  breakdown: DpsBreakdownEntry[]
  rawDps: NonNullable<GcsimRawStats['dps']>
  rawDuration: NonNullable<GcsimRawStats['duration']>
}

export type TestRunResult = { ok: true; data: TestRunResultData } | { ok: false; error: string }

export type DetectTeamFn = (reader: GOReader, teamId: string) => TeamData | null
export type RunSimulationFn = (config: string) => Promise<GcsimRawResult>

const REQUEST_TYPE = 'CLICKYSIM_TEST_RUN'
const RESULT_TYPE = 'CLICKYSIM_TEST_RESULT'
const READY_ATTR = 'data-clickysim-ready'

export async function handleTestRun(
  payload: TestRunPayload,
  reader: GOReader,
  detectTeam: DetectTeamFn,
  runSimulation: RunSimulationFn,
): Promise<TestRunResult> {
  try {
    const team = detectTeam(reader, payload.teamId)
    if (!team || team.characters.length === 0) {
      return { ok: false, error: `Team not found or empty for teamId="${payload.teamId}"` }
    }
    const activeKey = findFirstStep(payload.rotation)?.characterKey ?? team.characters[0]!.key
    const config = generateFullConfig(
      team.characters,
      payload.rotation,
      payload.enemyConfig,
      charKeyToGcsim(activeKey),
      payload.simOptions,
      payload.weaponParams,
    )
    let raw: GcsimRawResult
    try {
      raw = await runSimulation(config)
    } catch (err) {
      // biome-ignore lint/suspicious/noConsole: e2e diagnostics — log failing gcsim config so triage from CI logs is possible
      console.error(`[clickysim-e2e] simulation failed; config was:\n${config}`)
      throw err
    }
    const stats = (raw.stats ?? raw) as GcsimRawStats
    if (!stats.dps || !stats.duration) {
      return { ok: false, error: 'simulation result missing dps/duration' }
    }
    const breakdown = adaptGcsimResult(raw, team.characters)
    return {
      ok: true,
      data: { gcsimConfig: config, breakdown, rawDps: stats.dps, rawDuration: stats.duration },
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  }
}

interface IncomingMessage {
  type: string
  requestId: string
  payload: TestRunPayload
}

export function mountTestHook(handler: (payload: TestRunPayload) => Promise<TestRunResult>): void {
  window.addEventListener('message', (ev: MessageEvent) => {
    if (ev.source !== window) return
    const msg = ev.data as IncomingMessage | null | undefined
    if (!msg || typeof msg !== 'object' || msg.type !== REQUEST_TYPE) return
    void handler(msg.payload).then((result) => {
      window.postMessage({ type: RESULT_TYPE, requestId: msg.requestId, ...result }, '*')
    })
  })
  document.documentElement.setAttribute(READY_ATTR, 'true')
}
