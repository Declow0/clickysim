/**
 * Message protocol types for Chrome Extension communication.
 *
 * Covers:
 * - Content script ↔ Service worker ↔ Offscreen document (ExtensionMessage)
 * - Offscreen orchestrator ↔ SimWorkers (SimRequest/SimResponse enums + response interfaces)
 * - Offscreen orchestrator ↔ Aggregator worker (AggRequest/AggResponse enums + response interfaces)
 *
 * Note: The actual workers (sim-worker.ts, agg-worker.ts) duplicate enums
 * because they run as classic workers via importScripts() and cannot import
 * ES modules. These types are used by the orchestrator and service worker.
 */

import type { GcsimRawResult, RotationLevel } from '@/domain/simulation/types'

// ─── Extension messages (content ↔ service worker ↔ offscreen) ─────

export type MessageTarget = 'sw' | 'offscreen' | 'content'

export type ExtensionMessage =
  | {
      target: 'offscreen'
      type: 'RUN_SIMULATION'
      configs: Array<{ level: RotationLevel; config: string }>
    }
  | { target: 'content'; type: 'SIM_PROGRESS'; level: RotationLevel; progress: number }
  | { target: 'content'; type: 'SIM_RESULT'; level: RotationLevel; result: GcsimRawResult }
  | { target: 'content'; type: 'SIM_ERROR'; level: RotationLevel; error: string }
  | { target: 'sw'; type: 'OFFSCREEN_READY' }
  | { target: 'sw'; type: 'LOAD_LOCALE'; lng: string }

export interface LoadLocaleResponse {
  bundle: Record<string, unknown> | null
}

// ─── SimWorker protocol ────────────────────────────────────────────

export enum SimRequest {
  Ready = 'ready',
  Initialize = 'initialize',
  Run = 'run',
}

export enum SimResponse {
  Failed = 'failed',
  Ready = 'ready',
  Initialized = 'initialized',
  Done = 'done',
}

export interface SimFailedResponse {
  type: SimResponse.Failed
  reason: string
}

export interface SimDoneResponse {
  type: SimResponse.Done
  result: Uint8Array
  itr: number
}

// ─── Aggregator protocol ───────────────────────────────────────────

export enum AggRequest {
  Ready = 'ready',
  Initialize = 'initialize',
  Add = 'add',
  Flush = 'flush',
}

export enum AggResponse {
  Failed = 'failed',
  Ready = 'ready',
  Initialized = 'initialized',
  Done = 'done',
  Result = 'result',
}

export interface AggFailedResponse {
  type: AggResponse.Failed
  reason: string
}

export interface AggResultResponse {
  type: AggResponse.Result
  result: GcsimRawResult
}
