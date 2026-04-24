/// <reference lib="webworker" />
export {} // make this a module to avoid duplicate declarations with sim-worker.ts

/**
 * Aggregator Worker — matches gcsim's aggregator.ts protocol exactly.
 * Loads Go WASM runtime, initializes aggregation, receives protobuf
 * iteration results, and produces flushed JSON statistics.
 */

// WASM global functions
declare function initializeAggregator(cfg: string): string
declare function aggregate(result: Uint8Array): string | null
declare function flush(): string
declare class Go {
  importObject: WebAssembly.Imports
  run(instance: WebAssembly.Instance): Promise<void>
}

enum AggRequest {
  Ready = 'ready',
  Initialize = 'initialize',
  Add = 'add',
  Flush = 'flush',
}

enum AggResponse {
  Failed = 'failed',
  Ready = 'ready',
  Initialized = 'initialized',
  Done = 'done',
  Result = 'result',
}

function ready(req: { wasm: string; wasmExec: string }) {
  try {
    importScripts(req.wasmExec)
  } catch (e) {
    postMessage({
      type: AggResponse.Failed,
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
      postMessage({ type: AggResponse.Ready })
    })
    .catch((e) => {
      postMessage({
        type: AggResponse.Failed,
        reason: e instanceof Error ? e.message : 'Unknown Error',
      })
    })
}

function initialize(req: { cfg: string }) {
  const resp = JSON.parse(initializeAggregator(req.cfg))
  if (resp.error) {
    return { type: AggResponse.Failed, reason: resp.error }
  }
  return { type: AggResponse.Initialized, result: resp }
}

function add(req: { result: Uint8Array }) {
  const resp = aggregate(req.result)
  if (resp != null) {
    return { type: AggResponse.Failed, reason: JSON.parse(resp).error }
  }
  return { type: AggResponse.Done }
}

function doFlush() {
  const resp = JSON.parse(flush())
  if (resp.error) {
    return { type: AggResponse.Failed, reason: resp.error }
  }
  return { type: AggResponse.Result, result: resp }
}

type AggWorkerRequest =
  | { type: AggRequest.Ready; wasm: string; wasmExec: string }
  | { type: AggRequest.Initialize; cfg: string }
  | { type: AggRequest.Add; result: Uint8Array }
  | { type: AggRequest.Flush }

function handleRequest(req: AggWorkerRequest) {
  switch (req.type) {
    case AggRequest.Ready:
      return ready(req)
    case AggRequest.Initialize:
      return postMessage(initialize(req))
    case AggRequest.Add:
      return postMessage(add(req))
    case AggRequest.Flush:
      return postMessage(doFlush())
    default:
      postMessage({
        type: AggResponse.Failed,
        reason: `Unknown request: ${(req as { type: string }).type}`,
      })
  }
}

onmessage = (ev) => handleRequest(ev.data as AggWorkerRequest)
