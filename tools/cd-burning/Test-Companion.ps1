$ErrorActionPreference='Stop'
foreach($name in @('Burn-Album.ps1','Burn-CDText.ps1','Install-Companion.ps1','Test-Companion.ps1','Wait-BlankDisc.ps1')){
 $tokens=$null;$errors=$null
 [void][System.Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot $name),[ref]$tokens,[ref]$errors)
 if($errors.Count){throw ($errors|Out-String)}
 Write-Host "PowerShell syntax OK: $name"
}
& node --check (Join-Path $PSScriptRoot 'local-companion.mjs')
if($LASTEXITCODE -ne 0){throw 'Companion syntax check failed'}
Write-Host 'Node companion syntax OK'
Write-Host 'No recording commands were executed; no disc required.'

. (Join-Path $PSScriptRoot 'Wait-BlankDisc.ps1')
$script:tries=0
$capacity=Wait-BlankDisc { $script:tries++; if($script:tries -lt 4){throw 'Not ready'}; 360000 } -TimeoutSeconds 2 -IntervalMilliseconds 10
if($capacity -ne 360000 -or $script:tries -ne 4){throw 'Delayed recognition test failed'}
$script:tries=0
try{Wait-BlankDisc { $script:tries++; throw 'Still absent' } -TimeoutSeconds 0 -IntervalMilliseconds 10;throw 'Expected timeout'}catch{if($_.Exception.Message -notmatch 'No blank compatible CD recognized'){throw}}
if($script:tries -ne 1){throw 'Timeout probe count incorrect'}
Write-Host 'Blank-disc retry and timeout mocks passed.'