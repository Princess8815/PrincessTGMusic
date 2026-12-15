# PrincessTG member music preview

**Pilot status:** The first real *Unburdened* excerpt did not meet the detection/quality gate. There is no approved catalog output from that test. Do not switch live playback or enable automatic publishing for the full catalog until a music-capable watermark passes the test on representative full tracks. The Admin preview fails closed when no verified MP3 is produced.

This is separate from Suno and ElevenLabs music generation. It uses owner-approved alternate copies from PrincessTG's site catalog. Existing originals, streaming playback, and public memberships remain unchanged. Aqualily and Marina may include an approved track in a finished export. Browser delivery does not prevent a determined user from extracting music bytes.

## Owner pilot

1. Pick **one song you own or are licensed to sublicense for use in members' finished productions**, including the intended commercial use. Work from a local copy and choose a representative spoken narration sample. Nothing is approved by default.
2. In a Python audio environment with FFmpeg, NumPy, compatible torch/torchaudio and [AudioSeal](https://github.com/facebookresearch/audioseal), run `python tools/member_music_watermark.py INPUT.wav NARRATION.wav NEW-COPY.mp3`. Models may be downloaded on first use. Audio stays on the machine running the script. The test is experimental: the model was trained for speech. A pass means the named pilot signal was detected at the script's thresholds on the baseline marked track, an MP3 transcode and a narration/AAC mix, with no matching detections in the unmarked source. It is not a universal watermark or proof of ownership, and its signal identifies PrincessTG, not each specific track by itself.
3. A/B listen to the original and candidate at equal loudness, including quieter sections, highs and stereo image. Test the actual studio WAV, then MP3/MP4 made from that WAV. If you can hear a distracting difference, or the detector does not reliably recognize the mark in the types of exports you plan to offer, stop and leave the track disabled.
4. Bind a **private**, separate R2 test bucket as `MEMBER_MUSIC_ASSETS` on the preview Worker. Upload only the verified alternate copy (never the original), with R2 custom metadata `watermarkVersion=princesstg-signal-v1` and `sha256=<actual digest>`. Configure `MEMBER_MUSIC_PREVIEW_ENABLED=1` only on the private authenticated server-side preview. Leave it unset in production. Each object is capped at 24 MiB; use tested compressed copies for longer songs.
5. Put `approved-music.json` in the same bucket. The example below is not a functioning approval. Use your verified digest and finalized track metadata. Add an exportable entry only after the rights, listening and detection checks pass.

```json
{"schema":1,"tracks":[{
  "id":"your-song-id",
  "title":"Your Song Title",
  "rightsCleared":true,
  "ownerApproved":true,
  "watermarkVerified":true,
  "watermarkVersion":"princesstg-signal-v1",
  "format":"mp3",
  "sha256":"REPLACE_WITH_64_LOWERCASE_HEX",
  "objectKey":"approved-watermarked/your-song-id-REPLACE_WITH_64_LOWERCASE_HEX.mp3"
}]}
```

Test the private preview by signing in as the owner (setup test), then a Flowey and an Aqualily tester. Flowey must not list or fetch member tracks. Aqualily should see only the song above, attach it to their episode, hear it in the local mix, and export a WAV with `Music: Your Song Title · A PrincessTG Creation` in the INFO comment. Verify a blocked or missing alternate cannot fall back to the original, and that removing its manifest entry blocks new loads. Do not use production member sessions or credits for these checks.

Automated Worker/RIFF tests: `node --test workers/voice-studio/member-music.test.mjs`. No private provider calls or music rights are assumed by these fixtures.

## Batch preparation and single-copy playback migration

The batch tool processes the public PrincessTG streaming catalog or a local masters folder. It stages new MP3 candidates off the website, leaves WAV backups and source objects untouched, and writes an auditable report. Install FFmpeg, curl, Python 3.11+, NumPy, Torch, matching torchaudio and [AudioSeal](https://github.com/facebookresearch/audioseal). AudioSeal may download model weights on the first run. The audio is processed locally. Do not use a repo directory for staging.

```powershell
python tools/member_music_batch.py inventory
python tools/member_music_batch.py prepare --public-catalog --narration narration.wav --staging C:\PrincessTGPrivate\WatermarkReview --limit 1
python tools/member_music_batch.py prepare --public-catalog --narration narration.wav --staging C:\PrincessTGPrivate\WatermarkReview --workers 2
```

Use `--source-dir` instead of `--public-catalog` when preparing local masters, but prepare from the existing streaming object if planning exact in-place replacements. The report records size, content hashes, negative-control, MP3, transcode and narrated AAC results, plus pre-encode signal-to-difference ratio. The copies do not qualify unless the signal clears the detector thresholds and the objective difference floor. Listening is still required; masking cannot be guaranteed by one metric. Only entries with status `candidate` can be reviewed. Failed tracks are left untouched and retried on rerun; previously verified candidates are skipped after a fresh hash check. Do not treat candidates as sublicensing approval.

A separate review file uses the exact candidate SHA:

```json
{"schema":1,"tracks":[{"id":"paste-track-id","sha256":"paste-candidate-sha256","listeningPassed":true,"rightsCleared":true}]}
```

For a **private member export** manifest, mark rightsCleared only where you have permission to sublicense the music, then run:

```powershell
python tools/member_music_batch.py approve --staging C:\PrincessTGPrivate\WatermarkReview --review C:\PrincessTGPrivate\review.json --assets C:\PrincessTGPrivate\ApprovedMemberTracks
```

Set `MEMBER_APPROVED_MUSIC_DIR` to that approved directory for local testing. This step does not publish to any provider. If the only-copy policy applies to cloud storage, do not duplicate this directory to R2: reference the one playback object with the hash-gated private adapter instead. The command below writes no media and does not publish the manifest. Keep the output private because it contains existing Firebase download URLs. The adapter must fail closed until each current playback object matches the reviewed watermark hash.

```powershell
python tools/member_music_batch.py reference --staging C:\PrincessTGPrivate\WatermarkReview --review C:\PrincessTGPrivate\review.json --output C:\PrincessTGPrivate\approved-firebase-music.json
```

For the **live music player**, `member_music_live_swap.py` defaults to a read-only plan. It can replace an existing MP3 at the same Firebase object key, preserving public download tokens, metadata and existing ACLs. The title and path remain intact so playlists and public player links do not need to change. Each write uses exact object generation and metageneration preconditions. The command verifies the current original bytes against the reviewed source hash before replacing and downloads the original public URL again to verify it serves the new candidate. It never targets WAV backups or deletes object versions. Existing GCS bucket versioning or soft-delete policies may keep and bill for prior generations; inspect before assuming immediate storage savings.

```powershell
python tools/member_music_live_swap.py --staging C:\PrincessTGPrivate\WatermarkReview --review C:\PrincessTGPrivate\review.json --track PASTE_REVIEWED_TRACK_ID
```

Run one reviewed track first, listen to the live player and check a saved playlist before any bulk migration. Explicit live apply also requires a new receipt path, confirmed WAV backups, a supported Google access token with object read/write permission, and the `--apply --confirm REPLACE_ONLY_LIVE_MP3S --wav-backups-confirmed` flags. The credentials may come from local Google application-default login or the `PRINCESSTG_GCS_ACCESS_TOKEN` environment variable; do not put keys in source files or command arguments. If a receipt is left at `applying`, inspect the live generation and hash before retrying; some failures can happen after a write. Firebase upload preparation, migration and member-export rights are separate decisions.

## Automatically mark new songs in the local Admin preview

With the environment above installed, leave VS Code Live Server open and stop any old Node process on port 8787. Start the owner-only processing companion with a built-in, offline Windows speech sample:

```powershell
powershell -NoProfile -File .\scripts\start-admin-watermark.ps1
```

Optionally pass `-Narration "C:\Path\To\local-narration.wav"` to test with a different speech sample. Pass `-Python` with your virtual environment’s Python executable if needed, and `-Origin http://localhost:5502` if that’s your exact Live Server address. Open Admin → Add Song in the local preview. A new MP3 or WAV selected there goes to the loopback renderer. On a pass, the browser checks the exact SHA-256 of the marked MP3 and uploads only that one playback file to Firebase. The input and intermediates are deleted from the renderer’s temporary folder, and your backup WAV is never edited. If the model fails detection or the output is different, the upload stops. Attaching an existing file does not re-watermark it. This local-preview integration does not modify the current hosted Add Song or members’ private local song library.

Automated tests verify digest checks, no upload payload on rejection, and real-site administrator gating; they do not supply a production Firebase credential.

### Reuse the marked Firebase playback object without hosting a second copy
After reviewing audio differences and member-export rights, generate the private read-reference manifest with the `reference` command. Set `MEMBER_APPROVED_FIREBASE_MANIFEST` to its path in the terminal before starting the Member Studio connector. It takes priority over `MEMBER_APPROVED_MUSIC_DIR`. The connector contacts the fixed Firebase storage host using the existing playback reference and independently hashes the actual bytes before releasing the clip to Aqualily or Marina. If the live file is still the original, changed, moved, or missing, members cannot use it. The URL/token stays inside the connector. This avoids a second hosted audio file; it does not set cloud retention or publish a manifest.
