import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'

const ICON_SIZES = [16, 32, 48, 128]

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke-width="1.5" stroke-linecap="round">
  <circle cx="24" cy="24" r="17" fill="none" stroke="#7b5d7e" stroke-dasharray="17.802" stroke-dashoffset="17.802" stroke-linecap="round"/>
  <g fill="none" stroke="#ffd98a">
    <path d="M 24 4 A 17.5 17.5 0 0 0 17.34 18.26"/>
    <path d="M 17.91 22.21 A 17.5 17.5 0 0 0 41.32 34"/>
    <path d="M 41.32 34 A 17.5 17.5 0 0 0 32.30 21.10"/>
    <path d="M 28.60 19.62 A 17.5 17.5 0 0 0 6.68 34"/>
    <path d="M 6.68 34 A 17.5 17.5 0 0 0 22.36 32.64"/>
    <path d="M 25.49 30.17 A 17.5 17.5 0 0 0 24 4"/>
  </g>
</svg>`

const outDir = resolve(process.cwd(), 'public/icons')
mkdirSync(outDir, { recursive: true })

for (const size of ICON_SIZES) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } })
    .render()
    .asPng()
  writeFileSync(resolve(outDir, `icon-${size}.png`), png)
  console.log(`wrote public/icons/icon-${size}.png (${png.length} bytes)`)
}
