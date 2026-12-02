$ErrorActionPreference='Stop'
$node=(Get-Command node.exe -CommandType Application).Source
$script=Join-Path $PSScriptRoot 'local-companion.mjs'
if(!(Test-Path -LiteralPath $script)){throw 'Companion file missing.'}
if((Get-Process -Name node -ErrorAction SilentlyContinue) -and (Test-NetConnection -ComputerName 127.0.0.1 -Port 47821 -InformationLevel Quiet -WarningAction SilentlyContinue)){throw 'Stop the running CD companion first (Ctrl+C in its window), then rerun this installer.'}
$homeDir=Join-Path $env:LOCALAPPDATA 'PrincessTG-CD-Burning'
New-Item -ItemType Directory -Path $homeDir -Force|Out-Null
# Use a per-user Startup shortcut. It runs without admin rights and can be removed.
$startup=[Environment]::GetFolderPath('Startup')
$shell=New-Object -ComObject WScript.Shell
$link=$shell.CreateShortcut((Join-Path $startup 'PrincessTG CD Burning.lnk'))
$link.TargetPath=$node
$link.Arguments='"'+$script+'"'
$link.WorkingDirectory=$PSScriptRoot
$link.WindowStyle=7
$link.Description='Local owner-only CD burning companion'
$link.Save()
Start-Process -FilePath $node -ArgumentList ('"'+$script+'"') -WorkingDirectory $PSScriptRoot -WindowStyle Minimized
$pair=Join-Path $homeDir 'pairing.txt'
for($i=0;$i -lt 40 -and !(Test-Path -LiteralPath $pair);$i++){Start-Sleep -Milliseconds 250}
if(!(Test-Path -LiteralPath $pair)){throw 'Companion did not create pairing file. Launch manually to diagnose.'}
Write-Host 'Startup installed for this Windows user. Keep the repository in its current location.'
Write-Host ('Pairing code: '+(Get-Content -LiteralPath $pair -Raw).Trim())
Write-Host 'Paste the code into CD Burning Studio once. No disc was written.'
