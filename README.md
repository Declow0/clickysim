# ClickySim

> Clickable gcsim for Genshin Optimizer

## Features
- Automatic team detection from [Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/) for supported characters, artifacts and weapons
- Visual rotation editor with conditional blocks and user saved per-character presets
- gcsim WASM simulation runs locally
- Per-character DPS breakdown by elements, reactions and source
- Stat charts: MIN / Q₂ / AVG / MAX
- Export gcsim config for direct usage at [gcsim](https://gcsim.app/)

## Screenshots

### Team page

![Team page](docs/screenshots/team.png)

### Rotation editor

![Team page](docs/screenshots/filled-rotation.png)

### Preset editor
![Preset editor modal](docs/screenshots/preset-editor.png)

### Simulation
![Simulation Result](docs/screenshots/simulation-result.png)

## Installation

### Build from source
Prerequisites: Node.js 20+, Go 1.25+, Git.

Clone or download this repository, then:

```bash
cd clickysim
git submodule update --init --depth 1
npm install
npm run production
```

Load the unpacked extension:
1. Open `chrome://extensions`
2. Enable Developer mode
3. Click **Load unpacked** → select the `dist/` folder

## Usage
1. Open [Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/)
1. Go to **Teams** → select a team → **Team Settings**
1. Scroll down team page to extension panel
1. Click **Load Data** in extension panel
1. Build a rotation step by step
1. Click **Simulate** to run gcsim and view per-character DPS
1. Click **Export** to get gcsim config

## Tech
Preact 10, TypeScript, Vite, Biome, Vitest, Manifest V3, gcsim WASM.

The extension reads only from Genshin Optimizer's DOM/localStorage and loads local WASM.

## Credits
- [Genshin Optimizer](https://frzyc.github.io/genshin-optimizer/) by frzyc — character / artifact / weapon data and UI theming.
- [gcsim](https://gcsim.app/) — simulation engine compiled to WASM.
- Not affiliated with or endorsed by HoYoverse. Genshin Impact is a trademark of HoYoverse.

## License
MIT — see [LICENSE](LICENSE).
