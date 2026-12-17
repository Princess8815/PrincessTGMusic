# Regenerate the local-only catalog after adding a tested Setup to downloads/local.
$ErrorActionPreference='Stop'
$folder=Join-Path $PSScriptRoot '../downloads/local'
$files=@(Get-ChildItem -LiteralPath $folder -File | Where-Object {
    $_.Name -match '^Axolotl-RPG-Godot-[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}-Setup\.msi$'
} | Select-Object -ExpandProperty Name)
[IO.File]::WriteAllText((Join-Path $folder 'native-versions.json'),(ConvertTo-Json -InputObject @($files) -Compress),[Text.UTF8Encoding]::new($false))
$files
