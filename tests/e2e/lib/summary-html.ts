/**
 * Renders the per-scenario Allure summary attachment: a total-DPS table and a
 * per-character drift table. Static HTML — no user input reaches a sink.
 */

import type { Expected } from './assert-result'

export interface SummaryMeta {
  team: string[]
  tolerance: number
  numericThreshold: number
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;',
  )
}

export function summaryHtml(
  name: string,
  actual: Expected,
  expected: Expected | null,
  meta: SummaryMeta,
): string {
  const td = actual.totalStats.dps
  const ed = expected?.totalStats.dps
  const totalRows = [
    `<tr><th>actual</th><td>${td.min}</td><td>${td.q2}</td><td>${td.mean}</td><td>${td.max}</td></tr>`,
    ed
      ? `<tr><th>expected</th><td>${ed.min}</td><td>${ed.q2}</td><td>${ed.mean}</td><td>${ed.max}</td></tr>`
      : '',
  ]
    .filter(Boolean)
    .join('')

  const charRows = actual.characters
    .map((c) => {
      const e = expected?.characters.find((x) => x.key === c.key)
      const driftPct =
        e && e.totalDps.mean !== 0
          ? ((c.totalDps.mean - e.totalDps.mean) / e.totalDps.mean) * 100
          : null
      const driftCell =
        driftPct === null
          ? '—'
          : `<span style="color:${Math.abs(driftPct) > meta.tolerance * 100 ? '#c0392b' : '#27ae60'}">${driftPct.toFixed(1)}%</span>`
      return `<tr><td>${escapeHtml(c.key)}</td><td>${Math.round(c.totalDps.mean)}</td><td>${e ? Math.round(e.totalDps.mean) : '—'}</td><td>${driftCell}</td></tr>`
    })
    .join('')

  return `<!doctype html><meta charset="utf-8"><style>
body{font-family:system-ui,sans-serif;padding:16px;color:#222}
h1{margin:0 0 4px;font-size:18px}h2{margin:18px 0 6px;font-size:15px}
.meta{color:#666;font-size:12px;margin-bottom:8px}
table{border-collapse:collapse;font-size:13px}
th,td{border:1px solid #ddd;padding:4px 10px;text-align:right}
th:first-child,td:first-child{text-align:left}
thead th{background:#f5f5f5}
</style>
<h1>${escapeHtml(name)}</h1>
<div class="meta">team: ${meta.team.map(escapeHtml).join(' / ')} · tolerance ±${(meta.tolerance * 100).toFixed(0)}% · numericThreshold ${meta.numericThreshold}</div>
<h2>Total stats (DPS)</h2>
<table><thead><tr><th></th><th>min</th><th>q2</th><th>mean</th><th>max</th></tr></thead><tbody>${totalRows}</tbody></table>
<h2>Per-character DPS (mean)</h2>
<table><thead><tr><th>character</th><th>actual</th><th>expected</th><th>drift</th></tr></thead><tbody>${charRows}</tbody></table>`
}
