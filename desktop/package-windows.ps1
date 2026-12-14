$ErrorActionPreference = "Stop"
$version = "45.7.0"
$repo = Split-Path $PSScriptRoot -Parent
Set-Location $repo
node --check desktop/main.cjs
if ($LASTEXITCODE) { throw "Invalid desktop entry" }
node build-site.cjs cloudflare
if ($LASTEXITCODE -or !(Test-Path "dist/rpg/console.html")) { throw "Missing standalone RPG entry" }
$out = Join-Path $repo "out"
New-Item -ItemType Directory -Force $out | Out-Null
$file = "electron-v$version-win32-x64.zip"
$release = "https://github.com/electron/electron/releases/download/v$version"
Invoke-WebRequest "$release/$file" -OutFile "$out/$file"
Invoke-WebRequest "$release/SHASUMS256.txt" -OutFile "$out/SHASUMS256.txt"
$line = Get-Content "$out/SHASUMS256.txt" | Where-Object { $_ -match ([regex]::Escape($file) + '$') }
$hash = ($line -split '\s+')[0]
if (!$hash -or (Get-FileHash "$out/$file" -Algorithm SHA256).Hash -ne $hash) { throw "Electron archive checksum mismatch" }
$package = "$out/Axolotl RPG"
if (Test-Path $package) { Remove-Item $package -Recurse -Force }
Expand-Archive "$out/$file" -DestinationPath $package
Rename-Item "$package/electron.exe" "Axolotl RPG.exe"
if (Test-Path "$package/resources/default_app.asar") { Remove-Item "$package/resources/default_app.asar" }
$app = "$package/resources/app"
New-Item -ItemType Directory -Force "$app/dist" | Out-Null
Copy-Item desktop/main.cjs,desktop/preload.cjs $app
'{"name":"axolotl-rpg-pc","version":"0.1.0","main":"main.cjs","private":true}' | Set-Content "$app/package.json" -Encoding utf8
foreach ($directory in @("rpg","script","scripts","styles","data")) {
  if (Test-Path "dist/$directory") { Copy-Item "dist/$directory" "$app/dist/$directory" -Recurse }
}
Copy-Item dist/ptg-app-icon*.png "$app/dist/"
$zip = "$out/Axolotl-RPG-Windows-x64.zip"
if (Test-Path $zip) { Remove-Item $zip }
Compress-Archive -Path $package -DestinationPath $zip
