import type { RotationLevel } from '@/domain/simulation/types'
import {
  type AggFailedResponse,
  AggRequest,
  AggResponse,
  type AggResultResponse,
  type ExtensionMessage,
  type SimDoneResponse,
  type SimFailedResponse,
  SimRequest,
  SimResponse,
} from '@/infrastructure/messaging/types'
import { log } from '@/shared/log'

const WASM_URL = chrome.runtime.getURL('assets/gcsim.wasm.gz')
const WASM_EXEC_URL = chrome.runtime.getURL('assets/wasm_exec.js')
const NUM_SIM_WORKERS = 3
const FLUSH_INTERVAL_MS = 100
const DEFAULT_ITERATIONS = 1000

/**
 * Orchestrates gcsim WASM simulation using the real gcsim protocol:
 * - N sim workers (each loads WASM, runs simulate() per iteration)
 * - 1 aggregator worker (loads WASM, calls aggregate() + flush())
 * - Results are protobuf Uint8Array passed from workers → aggregator
 *
 * Workers are created once and reused across simulations.
 * Adapted from gcsim's WasmExecutor pattern.
 */

// ─── Worker pool (created once, reused) ────────────────────────────

let simWorkers: Worker[] = []
let aggWorker: Worker | null = null
let workersReady = false
let isRunning = false

function workerReady(worker: Worker, wasm: string, wasmExec: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const handler = (e: MessageEvent) => {
      worker.removeEventListener('message', handler)
      if (e.data.type === SimResponse.Ready || e.data.type === AggResponse.Ready) {
        resolve()
      } else {
        reject(new Error(e.data.reason ?? 'Worker failed to load WASM'))
      }
    }
    worker.addEventListener('message', handler)
    worker.postMessage({ type: SimRequest.Ready, wasm, wasmExec })
  })
}

function workerInit(worker: Worker, cfg: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const handler = (e: MessageEvent) => {
      worker.removeEventListener('message', handler)
      if (e.data.type === SimResponse.Initialized || e.data.type === AggResponse.Initialized) {
        resolve()
      } else {
        reject(new Error(e.data.reason ?? 'Worker init failed'))
      }
    }
    worker.addEventListener('message', handler)
    worker.postMessage({ type: SimRequest.Initialize, cfg })
  })
}

/**
 * Create workers and load WASM into each one. Reuses existing workers
 * if they were already created from a previous simulation.
 */
async function ensureWorkers(): Promise<void> {
  if (workersReady) return

  const simWorkerUrl = chrome.runtime.getURL('sim-worker.js')
  const aggWorkerUrl = chrome.runtime.getURL('agg-worker.js')

  // Create workers
  for (let i = 0; i < NUM_SIM_WORKERS; i++) {
    simWorkers.push(new Worker(simWorkerUrl))
  }
  aggWorker = new Worker(aggWorkerUrl)

  // Load WASM into all workers in parallel
  log.debug(`Loading WASM into ${NUM_SIM_WORKERS} sim workers + 1 aggregator...`)
  await Promise.all([
    ...simWorkers.map((w) => workerReady(w, WASM_URL, WASM_EXEC_URL)),
    workerReady(aggWorker, WASM_URL, WASM_EXEC_URL),
  ])

  workersReady = true
  log.debug('All workers loaded WASM')
}

/**
 * Parse iteration count from gcsim config string.
 * Looks for `iteration=N` or `iterations=N`.
 */
function parseIterations(config: string): number {
  const match = config.match(/iterations?\s*=\s*(\d+)/)
  return match ? parseInt(match[1]!, 10) : DEFAULT_ITERATIONS
}

/**
 * Cancel the current simulation. Terminates all workers and resets state.
 * Since we can't clear a worker's message queue, we must recreate them.
 */
function cancelSimulation(): void {
  if (!isRunning) return
  isRunning = false

  log.debug('Cancelling simulation, terminating workers...')
  for (const w of simWorkers) w.terminate()
  aggWorker?.terminate()
  simWorkers = []
  aggWorker = null
  workersReady = false
}

/**
 * Run a full simulation for one rotation level.
 */
async function runSimulation(level: RotationLevel, config: string): Promise<void> {
  if (isRunning) {
    cancelSimulation()
  }

  isRunning = true
  const iterations = parseIterations(config)

  try {
    await ensureWorkers()

    if (!aggWorker) throw new Error('Aggregator worker not available')

    // Initialize all workers with config
    log.debug(`Initializing workers for ${level} (${iterations} iterations)...`)
    await Promise.all([
      ...simWorkers.map((w) => workerInit(w, config)),
      workerInit(aggWorker, config),
    ])

    log.debug(`Running ${iterations} iterations for ${level}...`)

    // Set up periodic flush for progress reporting
    const flushInterval = setInterval(() => {
      if (isRunning && aggWorker) {
        aggWorker.postMessage({ type: AggRequest.Flush })
      }
    }, FLUSH_INTERVAL_MS)

    // Set up aggregator message handler for progress
    aggWorker.onmessage = (e: MessageEvent) => {
      if (e.data.type === AggResponse.Result) {
        // Intermediate progress — send to service worker → content script
        chrome.runtime.sendMessage({
          target: 'content',
          type: 'SIM_PROGRESS',
          level,
          progress: completed / iterations,
        } satisfies ExtensionMessage)
      }
      // AggResponse.Done from 'add' is just an ack, ignore it
    }

    let requested = 0
    let completed = 0
    const agg = aggWorker

    await new Promise<void>((resolve, reject) => {
      function sendNextIteration(worker: Worker) {
        if (requested >= iterations || !isRunning) return
        const itr = requested++
        worker.postMessage({ type: SimRequest.Run, itr })
      }

      for (const worker of simWorkers) {
        worker.onmessage = (e: MessageEvent) => {
          if (!isRunning) return

          if (e.data.type === SimResponse.Done) {
            const resp = e.data as SimDoneResponse
            // Forward protobuf result to aggregator, transferring the buffer
            agg.postMessage({ type: AggRequest.Add, result: resp.result }, [resp.result.buffer])
            completed++

            if (completed >= iterations) {
              clearInterval(flushInterval)

              // Final flush to get complete results
              const flushHandler = (fe: MessageEvent) => {
                if (fe.data.type === AggResponse.Result) {
                  agg.removeEventListener('message', flushHandler)
                  const result = (fe.data as AggResultResponse).result

                  chrome.runtime.sendMessage({
                    target: 'content',
                    type: 'SIM_RESULT',
                    level,
                    result,
                  } satisfies ExtensionMessage)

                  isRunning = false
                  resolve()
                } else if (fe.data.type === AggResponse.Failed) {
                  reject(new Error((fe.data as AggFailedResponse).reason))
                }
              }

              agg.onmessage = null
              agg.addEventListener('message', flushHandler)
              agg.postMessage({ type: AggRequest.Flush })
            } else {
              sendNextIteration(worker)
            }
          } else if (e.data.type === SimResponse.Failed) {
            clearInterval(flushInterval)
            reject(new Error((e.data as SimFailedResponse).reason))
          }
        }

        // Kick off initial iteration per worker
        sendNextIteration(worker)
      }
    })
  } catch (err) {
    isRunning = false

    // On error, terminate workers so they get recreated fresh next time
    for (const w of simWorkers) w.terminate()
    aggWorker?.terminate()
    simWorkers = []
    aggWorker = null
    workersReady = false

    chrome.runtime.sendMessage({
      target: 'content',
      type: 'SIM_ERROR',
      level,
      error: String(err),
    } satisfies ExtensionMessage)
  }
}

// ─── Message listener ──────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
  if (message.target !== 'offscreen') return false
  if (message.type === 'RUN_SIMULATION') {
    const configs = message.configs
    ;(async () => {
      for (const { level, config } of configs) {
        await runSimulation(level, config)
      }
    })()

    sendResponse({ ok: true })
    return true
  }

  return false
})

log.debug('Offscreen document loaded')
chrome.runtime.sendMessage({ target: 'sw', type: 'OFFSCREEN_READY' } satisfies ExtensionMessage)
