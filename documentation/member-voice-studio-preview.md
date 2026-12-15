# Starlight Member Voice Studio: private rehearsal

This branch never changes the existing owner Voice Studio or the live Creative
Credit wallet configuration. Do not merge for a public launch. The preview UI
is served at `/pages/member-voice-studio.html`. Only the active site owner
can use it by default; other active staff must be explicitly invited.

## Deploy the test-only Worker

1. Use the Cloudflare account that owns `princesstg-creative-sandbox`. Ensure
   `workers/ai/creative-wallet-test.sql` has initialized that database as
   **test**. The worker rejects every non-test wallet. Do not run this SQL
   on the live database.
2. On the private feature branch, enter the Firebase UID of the preview staff
   account(s), as a comma-separated list, in both `MEMBER_VOICE_PREVIEW_UIDS`
   and `VOICE_STUDIO_BYOK_PREVIEW_UIDS` in
   `workers/voice-studio/wrangler.member-preview.toml`. With no invite list, only the active site owner can use the preview. The Worker validates the real signed-in Firebase account, active
   staff status, the sandbox membership override, and the exact origin.
   Keep the two origin settings on the same preview hostname. If using Google
   sign-in, add that exact preview domain to Firebase Authentication's
   authorized domains first. Do not use the production website origin.
3. From the repository root, deploy from an authenticated Cloudflare CLI:
   ```text
   npx wrangler deploy --config workers/voice-studio/wrangler.member-preview.toml
   ```
   The UI expects `https://princesstg-member-voice-preview.transgirl1991.workers.dev`.
   If Cloudflare provides a different Worker hostname, update the preview's
   `API` constant to match that hostname.

In fixture mode the studio adds a one-time 250-credit **sandbox** receipt for
each approved staff tester. The fixtures are tones, not speech; no real key,
ElevenLabs calls, or provider spend is required. The personal-account lane makes
no wallet reservation and doesn't accept real keys. The preview has no fallback
from the personal account to the site wallet.

## Test without spending anything

- Change the existing AI sandbox test membership to Flowey, Aqualily, and
  Marina in turn; reload. Its saved approved-voice preset cap must read
  1, 5, and 10 respectively. A Bubbles tester cannot generate. Saving a
  preset means remembering a voice, not cloning somebody.
- Enter one short line, get a quote, generate, and play/download the WAV.
  The test-credit balance decreases once. Choose **My ElevenLabs account
  (test only)**, connect the test account, and try again; no credits are used.
- On the **same browser and site origin**, import a file through My Profile →
  Local Music. Return to the studio, mix it with the generated test WAV, then
  download and play the stereo mix. On another browser/device or after clearing
  site data, that local file is not synced.

## Optional real speech, owner only

Only after the owner chooses a billed smoke test: set `MEMBER_VOICE_MODE` to
`owner_smoke`, keep the preview staff-only, and set
`MEMBER_VOICE_APPROVED_VOICES_JSON` to specifically approved voice IDs and
names for this preview. Set `MEMBER_VOICE_USD_PER_1000` to the actual
replacement price for Flash v2.5 on the owner account and configure
`MEMBER_VOICE_SMOKE_DAILY` / `MEMBER_VOICE_SMOKE_MONTHLY` in sandbox credits
(the worker also limits each script to 200 characters). Set the dedicated,
restricted provider secret through the Worker secret prompt, not a file or chat:
```text
npx wrangler secret put MEMBER_VOICE_ELEVENLABS_KEY --config workers/voice-studio/wrangler.member-preview.toml
```
Use a scoped text-to-speech key with a low provider-side quota; the shared
ElevenLabs balance can still be billed. This does not unlock real member keys
or public paid generation. Review provider terms, actual per-model cost,
privacy notices, abuse handling, and intended plan before enabling either in
a separate production change.

## Music and publishing

Your approved PrincessTG catalog is separate from members’ own local music.
Use [the watermark pilot](./member-music-preview.md) to test one rights-cleared
site track before enabling its R2 binding. Do not use original catalog URLs for
member exports or promise the mark survives transcoding until it has been tested
on the actual track.

Local imports and their downloads do not publish anything. Selective sharing
will require an explicit uploaded copy, per-recipient access and revocation;
a local IndexedDB ID cannot be shared to another device. Radio submission must
be a separate opt-in and staff approval. Content screening and genre suggestions
can triage a radio queue, not certify it: uncertain content stays unpublished,
and genres remain editable. No public catalog, selective upload, or radio
publishing is enabled in this branch.
