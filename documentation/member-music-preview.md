# PrincessTG member music preview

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
