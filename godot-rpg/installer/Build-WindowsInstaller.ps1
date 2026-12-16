param(
    [Parameter(Mandatory)][string] $ExportPath,
    [Parameter(Mandatory)][string] $OutputPath,
    [string] $Wix = 'wix',
    [ValidatePattern('^\d+\.\d+\.\d+$')][string] $Version = '0.1.0'
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $ExportPath).Path
$required = @('Axolotl RPG.exe', 'data_AxolotlRpg_windows_x86_64\AxolotlRpg.dll',
    'Godot-LICENSE.txt', 'Godot-THIRD-PARTY.txt')
foreach ($relative in $required) {
    if (!(Test-Path -LiteralPath (Join-Path $root $relative) -PathType Leaf)) {
        throw "Missing required Windows export file: $relative"
    }
}
$output = [System.IO.Path]::GetFullPath($OutputPath)
if ([IO.Path]::GetExtension($output) -ne '.msi') { throw 'Output must be an MSI.' }
$prefix = $root.TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
if ($output.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Put the installer outside the export folder.'
}
function Xml([string] $value) { return [Security.SecurityElement]::Escape($value) }
function Id([string] $name) {
    if (!$name) { return 'Root' }
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($name.ToLowerInvariant())))).Replace('-','').Substring(0,32) }
    finally { $sha.Dispose() }
}
function FolderXml([string] $path, [string] $relative) {
    $folderId = Id $relative
    if ($relative) { '<Directory Id="D' + $folderId + '" Name="' + (Xml ([IO.Path]::GetFileName($path))) + '">' }
    $sectionDir = if ($relative) { 'D' + $folderId } else { 'INSTALLFOLDER' }
    $files = Get-ChildItem -LiteralPath $path -File | Sort-Object Name
    foreach ($file in $files) {
        $fileId = Id ([IO.Path]::Combine($relative,$file.Name))
        $isGame = !$relative -and $file.Name -eq 'Axolotl RPG.exe'
        $binaryId = if ($isGame) { 'MainExe' } else { 'F' + $fileId }
        $guid = [guid]::ParseExact((Id ("ptg-axolotl-preview:" + $fileId)),"N").ToString("B")
        '<Component Id="C' + $fileId + '" Guid="' + $guid + '">'
        '<File Id="' + $binaryId + '" Source="' + (Xml $file.FullName) + '" />'
        '<RegistryValue Root="HKCU" Key="Software\PrincessTG Creations\AxolotlRPGPreview\Files" Name="' + $fileId + '" Type="integer" Value="1" KeyPath="yes" />'
        if ($file -eq $files[0]) { '<RemoveFolder Id="R' + $folderId + '" Directory="' + $sectionDir + '" On="uninstall" />' }
        '</Component>'
    }
    foreach ($dir in (Get-ChildItem -LiteralPath $path -Directory | Sort-Object Name)) {
        if ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unexpected linked directory: $($dir.Name)" }
        FolderXml $dir.FullName ([IO.Path]::Combine($relative,$dir.Name))
    }
    if ($relative) { '</Directory>' }
}

$data = FolderXml $root ''
$componentIds = [regex]::Matches(($data -join "`n"),'<Component Id="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
$refs = foreach ($component in $componentIds) { "<ComponentRef Id=`"$component`" />" }
$wxs = @"
<Wix xmlns="http://wixtoolset.org/schemas/v4/wxs">
  <Package Name="Axolotl RPG Windows Preview" Manufacturer="PrincessTG Creations" Version="$Version"
      UpgradeCode="{8CC66D49-E00C-4ABF-A269-4680328B60BD}" Scope="perUser">
    <MediaTemplate EmbedCab="yes" CompressionLevel="high" />
    <MajorUpgrade DowngradeErrorMessage="A newer Axolotl RPG preview is already installed." />
    <StandardDirectory Id="LocalAppDataFolder">
      <Directory Id="ProgramsFolder" Name="Programs">
        <Directory Id="PublisherFolder" Name="PrincessTG Creations">
          <Directory Id="INSTALLFOLDER" Name="Axolotl RPG Preview">
            $($data -join "`n")
          </Directory>
        </Directory>
      </Directory>
    </StandardDirectory>
    <StandardDirectory Id="ProgramMenuFolder">
      <Component Id="GameShortcut" Guid="*">
        <Shortcut Id="StartGame" Name="Axolotl RPG Preview" Target="[#MainExe]" WorkingDirectory="INSTALLFOLDER" />
        <RegistryValue Root="HKCU" Key="Software\PrincessTG Creations\AxolotlRPGPreview" Name="Shortcut" Type="integer" Value="1" KeyPath="yes" />
      </Component>
    </StandardDirectory>
    <Feature Id="Game" Title="Axolotl RPG Preview" Level="1">
      <ComponentRef Id="GameShortcut" />
      $($refs -join "`n")
    </Feature>
  </Package>
</Wix>
"@
$outDir = [IO.Path]::GetDirectoryName($output)
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$source = Join-Path $outDir 'AxolotlRpg.Generated.wxs'
[IO.File]::WriteAllText($source,$wxs,(New-Object Text.UTF8Encoding($false)))
& $Wix build -arch x64 -o $output $source
if ($LASTEXITCODE -ne 0) { throw "WiX exited with code $LASTEXITCODE." }
Get-FileHash -LiteralPath $output -Algorithm SHA256
