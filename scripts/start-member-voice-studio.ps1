param(
    [ValidatePattern('^http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}$')]
    [string]$Origin = 'http://127.0.0.1:5502',
    [ValidatePattern('^(?:bubbles|flowey|aqualily|marina)?$')]
    [string]$PreviewTier = '',
    [switch]$ReplaceSavedKey,
    [switch]$ForgetSavedKey
)
$ErrorActionPreference = 'Stop'
$keyDirectory = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'PrincessTGMemberVoiceStudio'
$keyPath = Join-Path $keyDirectory 'member-key.dpapi'
if ($ForgetSavedKey) {
    if (Test-Path -LiteralPath $keyPath -PathType Leaf) {
        Remove-Item -LiteralPath $keyPath
    }
    Write-Host 'Saved local Member Voice Studio key removed. Stop the connector if it is running.'
    return
}

Write-Host 'The local key connector is retired. Open Members > Starlight Voice Studio and connect your own workspace there.'
