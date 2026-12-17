param([string] $Revision='HEAD')
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$sha=(& git -C $root rev-parse --verify "$Revision^{commit}").Trim()
if ($LASTEXITCODE -ne 0 -or $sha -notmatch '^[0-9a-f]{40}$') { throw 'Choose a committed preview revision.' }
$outDir=Join-Path $root 'rpg/downloads/local'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$zip=Join-Path $outDir 'Axolotl-RPG-Web-Preview-2.1.2.zip'
& git -C $root archive -1 --format=zip "--output=$zip" $sha -- rpg script styles assets data images audio audioPlayer pages index.html
if ($LASTEXITCODE -ne 0) { throw 'Could not archive the preview build.' }
Write-Output "Web Alpha 2.1.2 snapshot: $sha"
Get-Item -LiteralPath $zip | Select-Object Name,Length
