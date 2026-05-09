/// <reference lib="webworker" />
export {} // make this a module to avoid duplicate declarations with agg-worker.ts

/**
 * Simulation Worker — matches gcsim's worker.ts protocol exactly.
 * Loads Go WASM runtime, initializes the simulation config,
 * then runs iterations on demand returning protobuf Uint8Array results.
 */

// WASM global functions (declared by Go runtime after WASM loads)
declare function initializeWorker(cfg: string): string | null
declare function simulate(): Uint8Array | string
declare class Go {
  importObject: WebAssembly.Imports
  run(instance: WebAssembly.Instance): Promise<void>
}

enum WorkerRequest {
  Ready = 'ready',
  Initialize = 'initialize',
  Run = 'run',
}

enum WorkerResponse {
  Failed = 'failed',
  Ready = 'ready',
  Initialized = 'initialized',
  Done = 'done',
}

function ready(req: { wasm: string; wasmExec: string }) {
  try {
    // Load Go WASM runtime
    importScripts(req.wasmExec)
  } catch (e) {
    postMessage({
      type: WorkerResponse.Failed,
      reason: `Failed to load wasm_exec.js: ${e}`,
    })
    return
  }

  const go = new Go()

  fetch(req.wasm)
    .then((resp) => {
      if (!resp.body) throw new Error('Response has no body')
      const decompressed = resp.body.pipeThrough(new DecompressionStream('gzip'))
      return new Response(decompressed, {
        headers: { 'Content-Type': 'application/wasm' },
      })
    })
    .then((resp) => WebAssembly.instantiateStreaming(resp, go.importObject))
    .then((result) => {
      go.run(result.instance)
      postMessage({ type: WorkerResponse.Ready })
    })
    .catch((e) => {
      postMessage({
        type: WorkerResponse.Failed,
        reason: e instanceof Error ? e.message : 'Unknown Error',
      })
    })
}

function initialize(req: { cfg: string }) {
  const resp = initializeWorker(req.cfg)
  if (resp != null) {
    return { type: WorkerResponse.Failed, reason: JSON.parse(resp).error }
  }
  return { type: WorkerResponse.Initialized }
}

function run(req: { itr: number }) {
  try {
    const resp = simulate()
    if (typeof resp === 'string' || resp instanceof String) {
      return {
        type: WorkerResponse.Failed,
        reason: JSON.parse(resp as string).error,
      }
    }
    return { type: WorkerResponse.Done, result: resp, itr: req.itr }
  } catch (e) {
    return { type: WorkerResponse.Failed, reason: `simulate() failed: ${e}` }
  }
}

type SimWorkerRequest =
  | { type: WorkerRequest.Ready; wasm: string; wasmExec: string }
  | { type: WorkerRequest.Initialize; cfg: string }
  | { type: WorkerRequest.Run; itr: number }

function handleRequest(req: SimWorkerRequest) {
  switch (req.type) {
    case WorkerRequest.Ready:
      return ready(req)
    case WorkerRequest.Initialize:
      return postMessage(initialize(req))
    case WorkerRequest.Run:
      return postMessage(run(req))
    default:
      postMessage({
        type: WorkerResponse.Failed,
        reason: `Unknown request: ${(req as { type: string }).type}`,
      })
  }
}

onmessage = (ev) => handleRequest(ev.data as SimWorkerRequest)
