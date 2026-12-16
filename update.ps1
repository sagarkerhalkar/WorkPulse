# Command Centre - update in place (Windows).
# Double-click update.bat, or run:  powershell -ExecutionPolicy Bypass -File .\update.ps1
# 1) stops the running app  2) repairs Git if Windows put desktop.ini files inside it
# 3) downloads the latest code into THIS folder  4) removes old duplicate copies  5) starts the app
$ErrorActionPreference = "Continue"
$here = $PSScriptRoot
Set-Location $here
Write-Host ""
Write-Host "Command Centre updater  -  folder: $here" -ForegroundColor Cyan

Write-Host "`n== 1/5  Stopping the running app"
$old = @("D:\WorkPulse", "D:\CommandCentre", "D:\NTCommandCentre") | Where-Object { $_ -ne $here }
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object {
  $cl = $_.CommandLine
  $cl -and ($cl -like "*scripts*run.mjs*" -or $cl -like "*$here*next*" -or ($old | Where-Object { $cl -like "*$_*" }))
} | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; Write-Host "   stopped process $($_.ProcessId)" }

Write-Host "`n== 2/5  Repairing Git (removes stray desktop.ini files Windows adds)"
Get-ChildItem -Path (Join-Path $here ".git") -Recurse -Force -Filter desktop.ini -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

Write-Host "`n== 3/5  Downloading the latest code"
git fetch origin main
if ($LASTEXITCODE -ne 0) { Write-Host "   Could not reach GitHub. Check the internet connection and run again." -ForegroundColor Red; exit 1 }
git reset --hard origin/main   # your .env.local (keys) is never touched
git log --oneline -1
npm install --no-audit --no-fund

Write-Host "`n== 4/5  Removing old duplicate copies"
foreach ($dir in $old) {
  if (Test-Path (Join-Path $dir "package.json")) {
    $pkg = Get-Content (Join-Path $dir "package.json") -Raw
    if ($pkg -match '"name": "(nt-command-centre|nt-work-monitor)"') {
      $envFile = Join-Path $dir ".env.local"
      if ((Test-Path $envFile) -and -not (Test-Path (Join-Path $here ".env.local"))) { Copy-Item $envFile $here; Write-Host "   kept your keys: copied .env.local from $dir" }
      Remove-Item $dir -Recurse -Force -ErrorAction SilentlyContinue
      if (Test-Path $dir) { Write-Host "   could not fully delete $dir (a file is in use). Close it and delete it by hand." -ForegroundColor Yellow }
      else { Write-Host "   deleted $dir" }
    }
  }
}

Write-Host "`n== 5/5  Starting the app (Ctrl+C to stop)"
npm run dev
