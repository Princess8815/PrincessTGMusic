param(
    [ValidatePattern('^http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}$')]
    [string]$Origin = 'http://127.0.0.1:5502',
    [string]$TestSiteUid = ''
)
$ErrorActionPreference = 'Stop'
$previousKey = $env:VOICE_ELEVENLABS_TEST_KEY
$previousOrigin = $env:VOICE_ELEVENLABS_TEST_ORIGIN
$previousMode = $env:VOICE_ELEVENLABS_LOCAL_TEST
$previousUid = $env:VOICE_ELEVENLABS_TEST_UID
try {
    Read-Host 'Copy the restricted ElevenLabs test key, then press Enter here without pasting' | Out-Null
    $testKey = (Get-Clipboard -Raw).Trim()
    if ($testKey -notmatch '^[A-Za-z0-9_-]{20,200}$' -or $testKey -match '^(sk-|sk_(test|live)_)') {
        throw 'Clipboard did not look like an ElevenLabs key. No server was started.'
    }
    $env:VOICE_ELEVENLABS_TEST_KEY = $testKey
    Remove-Variable testKey
    $env:VOICE_ELEVENLABS_TEST_ORIGIN = $Origin
    $env:VOICE_ELEVENLABS_LOCAL_TEST = 'yes'
    $env:VOICE_ELEVENLABS_TEST_UID = $TestSiteUid
    Write-Host "Local rehearsal page: ${Origin}/pages/elevenlabs-rehearsal.html"
    node (Join-Path $PSScriptRoot 'community-local-server.mjs')
} finally {
    $env:VOICE_ELEVENLABS_TEST_KEY = $previousKey
    $env:VOICE_ELEVENLABS_TEST_ORIGIN = $previousOrigin
    $env:VOICE_ELEVENLABS_LOCAL_TEST = $previousMode
    $env:VOICE_ELEVENLABS_TEST_UID = $previousUid
}
