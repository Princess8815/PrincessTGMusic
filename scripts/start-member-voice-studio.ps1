param(
    [ValidatePattern('^http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}$')]
    [string]$Origin = 'http://127.0.0.1:5502',
    [ValidatePattern('^(?:bubbles|flowey|aqualily|marina)?$')]
    [string]$PreviewTier = '',
    [ValidatePattern('^(?:[A-Za-z0-9_-]{1,128})?$')]
    [string]$TestAccountUid = ''
)
$ErrorActionPreference = 'Stop'
$priorKey = $env:MEMBER_ELEVENLABS_LOCAL_KEY
$priorFlag = $env:MEMBER_ELEVENLABS_LOCAL
$priorOrigin = $env:MEMBER_ELEVENLABS_LOCAL_ORIGIN
$priorTier = $env:MEMBER_ELEVENLABS_PREVIEW_TIER
$priorTestUid = $env:MEMBER_ELEVENLABS_TEST_UID
try {
    Read-Host 'Copy YOUR restricted ElevenLabs key, then press Enter here without pasting' | Out-Null
    $memberKey = (Get-Clipboard -Raw).Trim()
    if ($memberKey -notmatch '^[A-Za-z0-9_-]{20,200}$' -or $memberKey -match '^(sk-|sk_(test|live)_)') {
        throw 'Clipboard did not look like an ElevenLabs key. No server was started.'
    }
    $env:MEMBER_ELEVENLABS_LOCAL_KEY = $memberKey
    Remove-Variable memberKey
    $env:MEMBER_ELEVENLABS_LOCAL = 'yes'
    $env:MEMBER_ELEVENLABS_LOCAL_ORIGIN = $Origin
    $env:MEMBER_ELEVENLABS_PREVIEW_TIER = $PreviewTier
    $env:MEMBER_ELEVENLABS_TEST_UID = $TestAccountUid
    Write-Host "Open index.html with Live Server at $Origin and select Member Voice Studio."
    node (Join-Path $PSScriptRoot 'community-local-server.mjs')
} finally {
    $env:MEMBER_ELEVENLABS_LOCAL_KEY = $priorKey
    $env:MEMBER_ELEVENLABS_LOCAL = $priorFlag
    $env:MEMBER_ELEVENLABS_LOCAL_ORIGIN = $priorOrigin
    $env:MEMBER_ELEVENLABS_PREVIEW_TIER = $priorTier
    $env:MEMBER_ELEVENLABS_TEST_UID = $priorTestUid
}
