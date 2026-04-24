@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0\.."

echo === Production Build ===
echo.

:: 1. Initialize submodules
echo [1/7] Checking git submodules...
if not exist "vendor\gcsim\.git" (
  echo   Initializing submodules ^(shallow clone^)...
  git submodule update --init --depth 1
  if errorlevel 1 (
    echo ERROR: Failed to initialize submodules.
    exit /b 1
  )
) else (
  echo   Submodules already initialized.
)

:: Verify both submodules exist
if not exist "vendor\gcsim\cmd" (
  echo ERROR: vendor\gcsim is missing or incomplete. Run: git submodule update --init --depth 1
  exit /b 1
)
if not exist "vendor\genshin-optimizer\libs" (
  echo ERROR: vendor\genshin-optimizer is missing or incomplete. Run: git submodule update --init --depth 1
  exit /b 1
)

:: 2. Extract data
echo.
echo [2/7] Extracting game data...
call npm run extract-data
if errorlevel 1 (
  echo ERROR: Data extraction failed.
  exit /b 1
)

:: 3. Build WASM
echo.
echo [3/7] Building gcsim WASM...
where go >nul 2>nul
if errorlevel 1 (
  echo ERROR: Go is not installed. Install Go from https://go.dev/dl/ and ensure 'go' is in PATH.
  exit /b 1
)
for /f "tokens=*" %%i in ('go version') do echo   Go version: %%i

call npm run build-wasm
if errorlevel 1 (
  echo ERROR: WASM build failed.
  exit /b 1
)

:: 4. Lint
echo.
echo [4/7] Running linter...
call npm run lint
if errorlevel 1 (
  echo ERROR: Linter found issues.
  exit /b 1
)

:: 5. Test
echo.
echo [5/7] Running tests...
call npm run test
if errorlevel 1 (
  echo ERROR: Tests failed.
  exit /b 1
)

:: 6. Build
echo.
echo [6/7] Creating production build...
call npm run build
if errorlevel 1 (
  echo ERROR: Build failed.
  exit /b 1
)

:: 7. Verify dist is console-silent
echo.
echo [7/7] Verifying dist\ is console-silent...
set CONSOLE_FAIL=
for /r dist %%f in (*.js) do if /i not "%%~nxf"=="wasm_exec.js" findstr /R /C:"console\.log" /C:"console\.info" /C:"console\.warn" /C:"console\.error" /C:"console\.debug" "%%f" >nul && set CONSOLE_FAIL=1
if defined CONSOLE_FAIL (
  echo ERROR: dist\ contains console.* calls.
  exit /b 1
)
echo OK: dist\ has no console.* calls.

echo.
echo === Production build complete! ===
echo Output: dist\
