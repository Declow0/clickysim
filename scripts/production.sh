#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "=== Production Build ==="
echo ""

# 1. Initialize submodules
echo "[1/7] Checking git submodules..."
if [ ! -f "vendor/gcsim/.git" ] && [ ! -d "vendor/gcsim/.git" ]; then
  echo "  Initializing submodules (shallow clone)..."
  git submodule update --init --depth 1
else
  echo "  Submodules already initialized."
fi

# Verify both submodules exist
if [ ! -d "vendor/gcsim/cmd" ]; then
  echo "ERROR: vendor/gcsim is missing or incomplete. Run: git submodule update --init --depth 1"
  exit 1
fi
if [ ! -d "vendor/genshin-optimizer/libs" ]; then
  echo "ERROR: vendor/genshin-optimizer is missing or incomplete. Run: git submodule update --init --depth 1"
  exit 1
fi

# 2. Extract data
echo ""
echo "[2/7] Extracting game data..."
npm run extract-data

# 3. Build WASM
echo ""
echo "[3/7] Building gcsim WASM..."
if ! command -v go &>/dev/null; then
  echo "ERROR: Go is not installed. Install Go from https://go.dev/dl/ and ensure 'go' is in PATH."
  exit 1
fi
echo "  Go version: $(go version)"
npm run build-wasm

# 4. Lint
echo ""
echo "[4/7] Running linter..."
npm run lint

# 5. Test
echo ""
echo "[5/7] Running tests..."
npm run test

# 6. Build
echo ""
echo "[6/7] Creating production build..."
npm run build

# 7. Verify dist is console-silent
echo ""
echo "[7/7] Verifying dist/ is console-silent..."
if grep -rE --include='*.js' --exclude='wasm_exec.js' 'console\.(log|info|warn|error|debug)\s*\(' dist/; then
  echo "ERROR: dist/ contains console.* calls — prod build must be silent."
  exit 1
fi
echo "OK: dist/ has no console.* calls."

echo ""
echo "=== Production build complete! ==="
echo "Output: dist/"
