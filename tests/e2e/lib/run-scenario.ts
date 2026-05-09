import { randomUUID } from 'node:crypto'
import type { Page } from '@playwright/test'
import type { EnemyConfig, RotationEntry, SimOptions } from '../../../src/domain/rotation'
import type { DpsBreakdownEntry, GcsimRawStats } from '../../../src/domain/simulation/types'

export interface ScenarioPayload {
  teamId: string
  rotation: RotationEntry[]
  simOptions: SimOptions
  enemyConfig: EnemyConfig
  weaponParams?: Record<string, Record<string, number>>
}

export interface ScenarioResultData {
  gcsimConfig: string
  breakdown: DpsBreakdownEntry[]
  rawDps: NonNullable<GcsimRawStats['dps']>
  rawDuration: NonNullable<GcsimRawStats['duration']>
}

export type ScenarioResult = { ok: true; data: ScenarioResultData } | { ok: false; error: string }

export async function runScenarioOnPage(
  page: Page,
  payload: ScenarioPayload,
  timeoutMs = 60_000,
): Promise<ScenarioResult> {
  const requestId = randomUUID()
  return page.evaluate(
    async ({ requestId, payload, timeoutMs }) => {
      return await new Promise<ScenarioResult>((resolve, reject) => {
        const timer = setTimeout(() => {
          window.removeEventListener('message', onMessage)
          reject(new Error(`scenario timed out after ${timeoutMs}ms`))
        }, timeoutMs)
        const onMessage = (ev: MessageEvent): void => {
          if (ev.source !== window) return
          const msg = ev.data as {
            type?: string
            requestId?: string
            ok?: boolean
            data?: unknown
            error?: string
          } | null
          if (!msg || msg.type !== 'CLICKYSIM_TEST_RESULT' || msg.requestId !== requestId) return
          clearTimeout(timer)
          window.removeEventListener('message', onMessage)
          if (msg.ok === true) {
            resolve({ ok: true, data: msg.data as ScenarioResultData })
          } else {
            resolve({ ok: false, error: msg.error ?? 'unknown error' })
          }
        }
        window.addEventListener('message', onMessage)
        window.postMessage({ type: 'CLICKYSIM_TEST_RUN', requestId, payload }, '*')
      })
    },
    { requestId, payload, timeoutMs },
  ) as Promise<ScenarioResult>
}
