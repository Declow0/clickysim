/**
 * Tiny static server for the local Genshin Optimizer build.
 * SPA fallback: any request whose path does not resolve to a file falls back
 * to /index.html so GO's hash routing works.
 */
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { GO_DIST } from './build-go'

const PORT = Number(process.env.GO_E2E_PORT ?? 5179)

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
}

function resolveFile(urlPath: string): string {
  const clean = urlPath.split('?')[0]?.split('#')[0] ?? '/'
  const safe = normalize(clean).replace(/^([/\\])+/, '/')
  const candidate = join(GO_DIST, safe)
  try {
    const st = statSync(candidate)
    if (st.isFile()) return candidate
    if (st.isDirectory()) {
      const idx = join(candidate, 'index.html')
      if (statSync(idx).isFile()) return idx
    }
  } catch {
    /* fallthrough to SPA fallback */
  }
  return join(GO_DIST, 'index.html')
}

const server = createServer((req, res) => {
  const url = req.url ?? '/'
  const file = resolveFile(url === '/' ? '/index.html' : url)
  const type = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'
  res.setHeader('Content-Type', type)
  res.setHeader('Cache-Control', 'no-cache')
  createReadStream(file).pipe(res)
})

server.listen(PORT, () => {
  process.stdout.write(`[serve-go] http://localhost:${PORT}/ → ${GO_DIST}\n`)
})
