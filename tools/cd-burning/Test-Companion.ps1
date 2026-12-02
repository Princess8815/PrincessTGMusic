$ErrorActionPreference='Stop'
foreach($name in @('Burn-Album.ps1','Burn-CDText.ps1','Install-Companion.ps1','Test-Companion.ps1')){
 $tokens=$null;$errors=$null
 [void][System.Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot $name),[ref]$tokens,[ref]$errors)
 if($errors.Count){throw ($errors|Out-String)}
 Write-Host "PowerShell syntax OK: $name"
}
& node --check (Join-Path $PSScriptRoot 'local-companion.mjs')
if($LASTEXITCODE -ne 0){throw 'Companion syntax check failed'}
Write-Host 'Node companion syntax OK'
Write-Host 'No recording commands were executed; no disc required.'
