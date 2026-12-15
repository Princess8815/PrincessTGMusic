param(
    [string]$Narration = '',
    [string]$Python = 'python',
    [ValidatePattern('^http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}$')]
    [string]$Origin = 'http://127.0.0.1:5502'
)
$ErrorActionPreference = 'Stop'
$tempNarration = $null
$prior = @($env:ADMIN_WATERMARK_NARRATION,$env:ADMIN_WATERMARK_PYTHON,$env:ADMIN_WATERMARK_ORIGIN)
try {
    $env:ADMIN_WATERMARK_PYTHON = (Get-Command $Python -CommandType Application).Source
    & $env:ADMIN_WATERMARK_PYTHON -c "import torch, torchaudio, numpy, audioseal"
    if ($LASTEXITCODE -ne 0) { throw 'Install the AudioSeal dependencies in the chosen Python environment first.' }
    if (-not (Get-Command ffmpeg -CommandType Application -ErrorAction SilentlyContinue)) { throw 'FFmpeg must be on PATH.' }
    if ($Narration) {
        $env:ADMIN_WATERMARK_NARRATION = (Resolve-Path -LiteralPath $Narration).Path
    } else {
        try {
            Add-Type -AssemblyName System.Speech
            $tempNarration = Join-Path ([IO.Path]::GetTempPath()) ("starlight-watermark-" + [guid]::NewGuid() + ".wav")
            $voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
            try {
                $voice.Rate = -1
                $voice.SetOutputToWaveFile($tempNarration)
                $voice.Speak("This is a local speech sample for testing. We are checking that the music can still be recognized with narration over it. The source music and this sample remain on this device.")
            } finally { $voice.Dispose() }
            $env:ADMIN_WATERMARK_NARRATION = $tempNarration
        } catch { throw 'Windows speech is unavailable. Re-run with -Narration and the path to a local spoken WAV.' }
    }
    $env:ADMIN_WATERMARK_ORIGIN = $Origin
    Write-Host "Leave Live Server open at $Origin. Sign in as an administrator and use Add Song. The service does not upload anything by itself."
    node (Join-Path $PSScriptRoot 'community-local-server.mjs')
} finally {
    $env:ADMIN_WATERMARK_NARRATION = $prior[0]
    $env:ADMIN_WATERMARK_PYTHON = $prior[1]
    $env:ADMIN_WATERMARK_ORIGIN = $prior[2]
    if ($tempNarration -and (Test-Path -LiteralPath $tempNarration)) { Remove-Item -LiteralPath $tempNarration -Force }
}
