import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_SVG_PATH = resolve(__dirname, '..', 'src', 'shared', 'icons', 'app.svg')

const ICON_SIZES = [16, 32, 48, 128]

const PALETTE = {
  iconRing: '#7B5D7E', // matches --icon-circle in src/app/styles/base.css (rgb(123 93 126))
  iconArcs: '#FFD98A', // matches --icon-arcs in src/app/styles/base.css (rgb(255 217 138))
}

function loadAppSvg(): string {
  let svg = readFileSync(APP_SVG_PATH, 'utf-8')
  svg = svg.replace(/class="icon-ring"/g, `stroke="${PALETTE.iconRing}"`)
  svg = svg.replace(/class="icon-arcs"/g, `stroke="${PALETTE.iconArcs}"`)
  return svg
}

const outDir = resolve(__dirname, '..', 'public/icons')
mkdirSync(outDir, { recursive: true })

const svg = loadAppSvg()

for (const size of ICON_SIZES) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } })
    .render()
    .asPng()
  writeFileSync(resolve(outDir, `icon-${size}.png`), png)
  console.log(`wrote public/icons/icon-${size}.png (${png.length} bytes)`)
}
