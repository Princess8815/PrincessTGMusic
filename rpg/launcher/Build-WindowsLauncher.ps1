param([string] $OutputPath = (Join-Path $PSScriptRoot '../downloads/Axolotl-RPG-Launcher.exe'))
$ErrorActionPreference='Stop'
$compiler=Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
if (!(Test-Path -LiteralPath $compiler)) { throw 'The Windows .NET Framework C# compiler is required.' }
$output=[IO.Path]::GetFullPath($OutputPath)
New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName($output)) | Out-Null
& $compiler /nologo /target:winexe /optimize+ /platform:anycpu "/out:$output" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Web.Extensions.dll (Join-Path $PSScriptRoot 'AxolotlLauncher.cs') (Join-Path $PSScriptRoot 'ReleaseCatalog.cs')
if ($LASTEXITCODE -ne 0) { throw "Launcher build failed ($LASTEXITCODE)." }
$probe=Start-Process -FilePath $output -ArgumentList '--self-test' -WindowStyle Hidden -PassThru -Wait
if ($probe.ExitCode -ne 0) { throw 'Launcher self-test failed.' }
Get-Item -LiteralPath $output | Select-Object Name,Length
