# setup.ps1
# First-time only — allow local scripts:
#   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser

$Root = $PSScriptRoot

Write-Host ""
Write-Host "  [ LifeOS ]  Setting up..." -ForegroundColor Yellow
Write-Host ""

# ── Backend ───────────────────────────────────────────────
Write-Host "  Creating Python virtual environment..." -ForegroundColor DarkGray
Set-Location "$Root\backend"
python -m venv venv

Write-Host "  Installing Python dependencies..." -ForegroundColor DarkGray
& ".\venv\Scripts\pip.exe" install -r requirements.txt -q
Set-Location $Root

# ── Frontend ──────────────────────────────────────────────
Write-Host "  Installing Node dependencies..." -ForegroundColor DarkGray
Set-Location "$Root\frontend"
npm install --silent
Set-Location $Root

Write-Host ""
Write-Host "  Setup complete." -ForegroundColor Green
Write-Host ""

# ── Start servers (each in its own window) ────────────────
Write-Host "  Starting backend  :8000 ..." -ForegroundColor DarkGray
$backend = Start-Process powershell -PassThru -ArgumentList "-NoExit", "-Command", @"
  `$host.UI.RawUI.WindowTitle = 'LifeOS — Backend'
  Set-Location '$Root\backend'
  Write-Host '  [ backend ] http://localhost:8000/docs' -ForegroundColor Yellow
  python -m uvicorn main:app --reload --port 8000
"@

Write-Host "  Starting frontend :3000 ..." -ForegroundColor DarkGray
$frontend = Start-Process powershell -PassThru -ArgumentList "-NoExit", "-Command", @"
  `$host.UI.RawUI.WindowTitle = 'LifeOS — Frontend'
  Set-Location '$Root\frontend'
  Write-Host '  [ frontend ] http://localhost:3000' -ForegroundColor Cyan
  npm run dev
"@

Write-Host ""
Write-Host "  Frontend   http://localhost:3000" -ForegroundColor Green
Write-Host "  Backend    http://localhost:8000/docs" -ForegroundColor Green
Write-Host ""
Write-Host "  Both servers are running in separate windows." -ForegroundColor DarkGray
Write-Host "  Press Ctrl+C here (or close those windows) to stop everything." -ForegroundColor DarkGray
Write-Host ""

try {
    while ($true) { Start-Sleep -Seconds 2 }
} finally {
    Stop-Process -Id $backend.Id  -ErrorAction SilentlyContinue
    Stop-Process -Id $frontend.Id -ErrorAction SilentlyContinue
    Write-Host "  Stopped." -ForegroundColor DarkGray
}