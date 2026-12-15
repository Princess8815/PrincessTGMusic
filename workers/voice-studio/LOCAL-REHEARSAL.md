# Real ElevenLabs test on VS Code Live Server
This is a private connection rehearsal, not a public member integration. It
doesn't deploy a Worker, store keys in the browser or database, change the
production staff studio, or consume PrincessTG Creative Credits. Keep the public
member feature off until the public authentication and billing arrangement is
confirmed. The demo tone remains available separately.

1. Pull the preview branch. Leave Live Server running. In ElevenLabs, create a
   restricted test key with Text to Speech access and a small credit quota.
   Use a test workspace you control. The requests are billed there. Never put
   a real key in chat, a Git file, or the web page.
2. Stop the old community Node server with Ctrl+C (not Live Server). In the
   same PowerShell terminal, run:
   `powershell -NoProfile -File .\scripts\start-elevenlabs-rehearsal.ps1`
   When it prompts, copy the ElevenLabs key, then press Enter without pasting.
   Copy something else after startup to replace the clipboard contents.
   If your Live Server address differs, add `-Origin http://localhost:5502`
   (use the exact address in the browser, including the port).
3. Stay signed in to your real PrincessTG account in that same Live Server
   origin. Open `/pages/elevenlabs-rehearsal.html` or the local test link in
   Member Voice Studio. Generate one line, play it, download the MP3 and check
   usage in your test ElevenLabs workspace. There are just three generation
   attempts per server run; the provider-side key quota applies across restarts.
4. The signed-in site owner is admitted by default. To rehearse from your own
   controlled, email-verified non-admin site test account instead, pass
   `-TestSiteUid YOUR_TEST_FIREBASE_UID` before starting; only that account is
   admitted for this run. Other site accounts, the Firebase emulator and the
   role picker are denied. This setting does not prove public membership
   eligibility or customer account linking. Stop the process to disconnect.

If PowerShell blocks script files, run these lines directly in your usual
PowerShell tab instead, substituting just the Live Server origin as needed:
```powershell
Read-Host 'Copy the restricted ElevenLabs test key, then press Enter without pasting' | Out-Null
$env:VOICE_ELEVENLABS_TEST_KEY = (Get-Clipboard -Raw).Trim()
$env:VOICE_ELEVENLABS_TEST_ORIGIN = 'http://127.0.0.1:5502'
$env:VOICE_ELEVENLABS_LOCAL_TEST = 'yes'
node scripts/community-local-server.mjs
```
After stopping that manual run, clear the key from the terminal environment
with `Remove-Item Env:VOICE_ELEVENLABS_TEST_KEY`. An optional
`VOICE_ELEVENLABS_TEST_VOICE_ID` swaps the default example voice for another
voice available to the test key. If delivery is unconfirmed, check the
ElevenLabs workspace before retrying. The key and original script aren't
persisted by the local server; ElevenLabs receives the text to make the audio.
