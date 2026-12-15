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

$priorKey = $env:MEMBER_ELEVENLABS_LOCAL_KEY
$priorFlag = $env:MEMBER_ELEVENLABS_LOCAL
$priorOrigin = $env:MEMBER_ELEVENLABS_LOCAL_ORIGIN
$priorTier = $env:MEMBER_ELEVENLABS_PREVIEW_TIER
$inputKey = $null
$secureKey = $null
try {
    $saveKey = $false
    if (!$ReplaceSavedKey -and (Test-Path -LiteralPath $keyPath -PathType Leaf)) {
        try {
            $secureKey = Get-Content -LiteralPath $keyPath -Raw | ConvertTo-SecureString
        } catch {
            throw 'Windows could not unlock the saved member key. Run this script with -ReplaceSavedKey to update it.'
        }
    } else {
        if (!$ReplaceSavedKey -and ![string]::IsNullOrWhiteSpace($priorKey)) {
            # Only the deliberately member-scoped variable can be reused; never fall back to a staff key.
            $inputKey = $priorKey.Trim()
        } else {
            Read-Host 'Copy your restricted ElevenLabs member key, then press Enter here without pasting' | Out-Null
            $inputKey = ([string](Get-Clipboard -Raw)).Trim()
        }
        if ($inputKey -notmatch '^[A-Za-z0-9_-]{20,200}$' -or $inputKey -match '^(sk-|sk_(test|live)_)') {
            throw 'The value did not look like an ElevenLabs key. No key was saved and no server was started.'
        }
        $secureKey = ConvertTo-SecureString -String $inputKey -AsPlainText -Force
        $inputKey = $null
        $saveKey = $true
    }
    if ($saveKey) {
        [void][IO.Directory]::CreateDirectory($keyDirectory)
        $tempKeyPath = Join-Path $keyDirectory ([Guid]::NewGuid().ToString('N') + '.tmp')
        try {
            # PowerShell on Windows uses CurrentUser DPAPI when no encryption key is supplied.
            [IO.File]::WriteAllText($tempKeyPath, (ConvertFrom-SecureString -SecureString $secureKey))
            if ([IO.File]::Exists($keyPath)) {
                [IO.File]::Replace($tempKeyPath, $keyPath, [NullString]::Value)
            } else {
                [IO.File]::Move($tempKeyPath, $keyPath)
            }
        } finally {
            if ([IO.File]::Exists($tempKeyPath)) { [IO.File]::Delete($tempKeyPath) }
        }
        Write-Host 'Member key saved encrypted for this Windows user.'
    } else {
        Write-Host 'Reusing the saved local Member Voice Studio key.'
    }
    $env:MEMBER_ELEVENLABS_LOCAL_KEY = ([PSCredential]::new('member', $secureKey)).GetNetworkCredential().Password
    $env:MEMBER_ELEVENLABS_LOCAL = 'yes'
    $env:MEMBER_ELEVENLABS_LOCAL_ORIGIN = $Origin
    $env:MEMBER_ELEVENLABS_PREVIEW_TIER = $PreviewTier
    Write-Host "Open index.html with Live Server at $Origin and select Member Voice Studio."
    node (Join-Path $PSScriptRoot 'community-local-server.mjs')
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
} finally {
    $inputKey = $null
    if ($null -ne $secureKey) { $secureKey.Dispose() }
    $env:MEMBER_ELEVENLABS_LOCAL_KEY = $priorKey
    $env:MEMBER_ELEVENLABS_LOCAL = $priorFlag
    $env:MEMBER_ELEVENLABS_LOCAL_ORIGIN = $priorOrigin
    $env:MEMBER_ELEVENLABS_PREVIEW_TIER = $priorTier
}
