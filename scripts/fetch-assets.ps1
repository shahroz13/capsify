$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$root = Split-Path -Parent $PSScriptRoot
$whisperDir = Join-Path $root "resources\whisper"
$modelsDir = Join-Path $root "resources\models"
$fontsDir = Join-Path $root "resources\fonts"
$publicFontsDir = Join-Path $root "public\fonts"
$buildDir = Join-Path $root "build"

New-Item -ItemType Directory -Force -Path $whisperDir, $modelsDir, $fontsDir, $publicFontsDir, $buildDir | Out-Null

if (-not (Test-Path (Join-Path $whisperDir "main.exe"))) {
  Write-Host "1. Fetching latest whisper.cpp Windows x64 release..."
  $releases = Invoke-RestMethod -Uri "https://api.github.com/repos/ggml-org/whisper.cpp/releases?per_page=10" -Headers @{ "User-Agent" = "CaptionForge-Setup" }
  $asset = $null
  foreach ($rel in $releases) {
    $asset = $rel.assets | Where-Object { $_.name -eq "whisper-bin-x64.zip" } | Select-Object -First 1
    if ($asset) { break }
  }
  if (-not $asset) {
    throw "Could not find whisper-bin-x64.zip in recent releases."
  }

  $zipPath = Join-Path $env:TEMP "whisper-bin-x64.zip"
  Write-Host "Downloading $($asset.browser_download_url)..."
  & curl.exe -fL --retry 3 -o $zipPath $asset.browser_download_url

  $extractTemp = Join-Path $env:TEMP "whisper-extract"
  if (Test-Path $extractTemp) { Remove-Item -Recurse -Force $extractTemp }
  Expand-Archive -Path $zipPath -DestinationPath $extractTemp -Force

  Get-ChildItem -Path $extractTemp -Recurse -Include *.exe, *.dll | ForEach-Object {
    Copy-Item $_.FullName -Destination $whisperDir -Force
  }

  $mainExe = Join-Path $whisperDir "main.exe"
  $cliExe = Join-Path $whisperDir "whisper-cli.exe"
  if (-not (Test-Path $mainExe) -and (Test-Path $cliExe)) {
    Copy-Item $cliExe -Destination $mainExe -Force
  }

  Remove-Item $zipPath -Force -ErrorAction SilentlyContinue
  Remove-Item $extractTemp -Recurse -Force -ErrorAction SilentlyContinue
  Write-Host "Whisper binaries ready in $whisperDir"
} else {
  Write-Host "1. Whisper binaries already present."
}

Write-Host "2. Downloading bundled whisper models (tiny + base)..."
$tinyUrl = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin"
$baseUrl = "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin"
$tinyOut = Join-Path $modelsDir "ggml-tiny.bin"
$baseOut = Join-Path $modelsDir "ggml-base.bin"

if (-not (Test-Path $tinyOut) -or (Get-Item $tinyOut).Length -lt 1000000) {
  Write-Host "Downloading ggml-tiny.bin (~75MB)..."
  & curl.exe -fL --retry 3 -o $tinyOut $tinyUrl
}
if (-not (Test-Path $baseOut) -or (Get-Item $baseOut).Length -lt 1000000) {
  Write-Host "Downloading ggml-base.bin (~142MB)..."
  & curl.exe -fL --retry 3 -o $baseOut $baseUrl
}

Write-Host "3. Downloading 6 Google Fonts (Latin, Arabic/Urdu, Devanagari)..."
$fonts = @{
  "Montserrat-Bold.ttf"      = "https://github.com/google/fonts/raw/main/ofl/montserrat/static/Montserrat-Bold.ttf"
  "Poppins-Bold.ttf"         = "https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Bold.ttf"
  "NotoSansArabic-Bold.ttf"  = "https://github.com/google/fonts/raw/main/ofl/notosansarabic/static/NotoSansArabic-Bold.ttf"
  "Cairo-Bold.ttf"           = "https://github.com/google/fonts/raw/main/ofl/cairo/static/Cairo-Bold.ttf"
  "Inter-Bold.ttf"           = "https://github.com/google/fonts/raw/main/ofl/inter/static/Inter_18pt-Bold.ttf"
  "BebasNeue-Regular.ttf"    = "https://github.com/google/fonts/raw/main/ofl/bebasneue/BebasNeue-Regular.ttf"
}

foreach ($kv in $fonts.GetEnumerator()) {
  $dest1 = Join-Path $fontsDir $kv.Key
  $dest2 = Join-Path $publicFontsDir $kv.Key
  if (-not (Test-Path $dest1) -or (Get-Item $dest1).Length -lt 1000) {
    Write-Host "Downloading $($kv.Key)..."
    & curl.exe -fL --retry 3 -o $dest1 $kv.Value
  }
  if (Test-Path $dest1) {
    Copy-Item $dest1 -Destination $dest2 -Force
  }
}

Write-Host "4. Generating placeholder app icon (build/icon.ico)..."
$icoPath = Join-Path $buildDir "icon.ico"
if (-not (Test-Path $icoPath)) {
  Add-Type -AssemblyName System.Drawing
  $bmp = New-Object System.Drawing.Bitmap(256, 256)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point(256, 256)),
    ([System.Drawing.Color]::FromArgb(255, 79, 70, 229)),
    ([System.Drawing.Color]::FromArgb(255, 124, 58, 237))
  )
  $g.FillRectangle($bgBrush, 0, 0, 256, 256)
  $font = New-Object System.Drawing.Font("Segoe UI", 96, [System.Drawing.FontStyle]::Bold)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $g.DrawString("CF", $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF(0, 0, 256, 256)), $sf)
  $g.Dispose()
  $icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
  $fs = New-Object System.IO.FileStream($icoPath, [System.IO.FileMode]::Create)
  $icon.Save($fs)
  $fs.Close()
  $bmp.Dispose()
}

Write-Host "All assets fetched successfully!"
