/**
 * Security guard: forbids dangerous code-execution / HTML-injection patterns
 * in src/. Runs in the lint pipeline so a regression cannot land silently.
 *
 * Each rule has a one-line allow-token that an author MUST add on the same line
 * to acknowledge an intentional, audited use:
 *
 *   element.innerHTML = TRUSTED_STATIC_HTML // lint-security-allow: innerHTML — reason
 *
 * Without the token, the build fails. The token forces a code-review trail.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

interface Rule {
  id: string
  pattern: RegExp
  message: string
}

const RULES: Rule[] = [
  {
    id: 'innerHTML',
    pattern: /\.innerHTML\s*=/,
    message: 'Assigning to .innerHTML is an XSS sink. Build DOM with createElement + textContent.',
  },
  {
    id: 'outerHTML',
    pattern: /\.outerHTML\s*=/,
    message: 'Assigning to .outerHTML is an XSS sink. Replace nodes with createElement.',
  },
  {
    id: 'insertAdjacentHTML',
    pattern: /\.insertAdjacentHTML\s*\(/,
    message: 'insertAdjacentHTML is an XSS sink. Use insertAdjacentElement / createElement.',
  },
  {
    id: 'documentWrite',
    pattern: /document\.write(?:ln)?\s*\(/,
    message: 'document.write is an XSS sink and breaks page parsing. Build DOM nodes instead.',
  },
  {
    id: 'dangerouslySetInnerHTML',
    pattern: /dangerouslySetInnerHTML/,
    message: 'dangerouslySetInnerHTML is an XSS sink in Preact/React. Use children/text.',
  },
  {
    id: 'eval',
    pattern: /(?:^|[^.\w])eval\s*\(/,
    message: 'eval() executes arbitrary code (RCE risk). Refactor to data-driven logic.',
  },
  {
    id: 'newFunction',
    pattern: /new\s+Function\s*\(/,
    message: 'new Function() executes arbitrary code (RCE risk). Refactor to data-driven logic.',
  },
  {
    id: 'setTimeoutString',
    pattern: /set(?:Timeout|Interval)\s*\(\s*['"`]/,
    message: 'setTimeout/setInterval with a string argument is eval(). Pass a function.',
  },
  {
    id: 'executeScriptFunc',
    pattern: /chrome\.scripting\.executeScript\s*\(\s*\{[^}]*func\s*:/,
    message:
      'chrome.scripting.executeScript with runtime-built code can introduce RCE. Audit carefully and add an allow-token.',
  },
  {
    id: 'dynamicImport',
    pattern: /\bimport\s*\(\s*(?!['"`])/,
    message: 'Dynamic import() with a non-literal URL can load untrusted modules.',
  },
]

const ALLOW_PREFIX = 'lint-security-allow:'
const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/(\w):\//, '$1:/')
const SRC = join(ROOT, 'src')
const SELF = relative(ROOT, new URL(import.meta.url).pathname.replace(/^\/(\w):\//, '$1:/'))

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) {
      yield* walk(full)
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry)) {
      yield full
    }
  }
}

interface Violation {
  file: string
  line: number
  ruleId: string
  message: string
  source: string
}

function scanFile(path: string): Violation[] {
  const text = readFileSync(path, 'utf8')
  const lines = text.split(/\r?\n/)
  const violations: Violation[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    // Skip comment-only lines (so this script's own rule strings don't self-trigger).
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) continue
    for (const rule of RULES) {
      if (!rule.pattern.test(line)) continue
      const allowTag = `${ALLOW_PREFIX} ${rule.id}`
      if (line.includes(allowTag)) continue
      violations.push({
        file: path,
        line: i + 1,
        ruleId: rule.id,
        message: rule.message,
        source: line.trim(),
      })
    }
  }
  return violations
}

function main(): void {
  const violations: Violation[] = []
  for (const file of walk(SRC)) {
    if (relative(ROOT, file) === SELF) continue
    violations.push(...scanFile(file))
  }
  if (violations.length === 0) {
    console.log(`lint-security: OK (${RULES.length} rules, no violations)`)
    return
  }
  console.error(`lint-security: ${violations.length} violation(s):\n`)
  for (const v of violations) {
    const rel = relative(ROOT, v.file).replace(/\\/g, '/')
    console.error(`  ${rel}:${v.line}  [${v.ruleId}]`)
    console.error(`    ${v.message}`)
    console.error(`    > ${v.source}`)
    console.error(
      `    To override (with code-review justification): append ` +
        `\`// ${ALLOW_PREFIX} ${v.ruleId} — <reason>\` to the line.`,
    )
    console.error()
  }
  process.exit(1)
}

main()
