# Starlight Song Studio (owner preview)

The site and ChatGPT have separate sign-ins. The studio uses an active, verified PrincessTG owner account; regular, admin and Voice Studio-only accounts do not qualify. The Suno ChatGPT plugin uses the Suno account that the owner authorizes. This branch does not deploy changes to main, alter account roles, use a Suno API key, store Suno OAuth tokens or spend Suno credits on its own.

## Create a track

1. In [the official Suno plugin](https://chatgpt.com/plugins/suno?open_in_app=1), install and connect your Suno account. Start a ChatGPT conversation with **@Suno**.
2. Sign in to PrincessTG Creations **on the preview origin** and open **/pages/suno-studio**. Enter directions independently (vocals, groove, instruments, structural notes and exclusions). Copy a refinement request to ask ChatGPT to edit just one element, or copy the final Suno request. Review the inputs in ChatGPT before authorizing generation. Musical directions guide Suno, not deterministic controls.
3. Use **Audio** for a track to build from and **Inspiration** for sonic direction only. Search the PrincessTG catalog independently for either slot, enter a Suno title/link or choose directly from your connected Suno library in ChatGPT, or name a file you will attach in ChatGPT. Private Suno data is not synced to the site. Native Inspire can require a Suno playlist; your request asks the plugin to confirm the available operation before spending any credits. Enter the exact saved Suno Custom Voice name if you want to use it.
4. The master draft holds up to 50,000 Unicode code points, separate from the editable per-part target (initially 5,000, not a promise about a model). If the draft is split, send part 1 first, then extend the particular take using the remaining parts. Never send all parts in one request assuming Suno will accept them.
5. Download the take you keep from Suno. Import its MP3 or another supported track up to 24 MiB. Use the lyrics in actual performance order, including repeated lines and omitting skips. If alignment struggles on a dense mix, try a vocal stem exported from the same zero point. Confirm the positions against playback; a forced aligner assumes supplied lyrics are present and can sometimes assign a time even for a skipped line. The editor lets you scrub, set times, and export SRT, WebVTT, LRC, or JSON with word timestamps. Audio stays local unless you click and confirm automatic timing.

## Import Suno’s timings without ElevenLabs

In a chat with @Suno, request word timing for the exact finished take and ask for the original word-timing result as a JSON file, without changing the timestamps. The editor accepts Suno’s `word`, `start_s`, `end_s` and `success` fields, as well as normalized `text`, `start` and `end` in seconds. Suno may still be computing or may not have alignment for a take. Load its matching audio and sung lyrics, then import the timing JSON. Words Suno marked unsuccessful are flagged for review.

## Enable automatic timing on the isolated preview

An ElevenLabs API key allowed to use forced alignment is needed. Create a restricted key and set a spend limit in ElevenLabs. Do not put the key in the website, Git, or chat. Wrangler's prompt accepts it as a secret:

    npx wrangler secret put ELEVENLABS_API_KEY --config workers/suno-studio/wrangler.toml
    npx wrangler deploy --config workers/suno-studio/wrangler.toml

Deploy in the PrincessTG Cloudflare account and use the exact worker name and origin in the branch. The production Voice Studio Worker is not modified or needed. The auth check uses the caller's verified Firebase token to read their own profile; no Firebase service account secret is required. The stable branch alias is allow-listed; individual hash-based deployment aliases are not. The preview origin may need to be listed in Firebase Authentication's Authorized domains for popup sign-in. Until the separate worker is configured, draft tools, playback and manual timing can run without it.

### Verification

    node --test tests/suno-studio.test.mjs

Tests use synthetic provider word timing and mocked HTTP calls. They do not spend any credits or establish real-world singing transcription quality. Verify that with an owner-authorized test take before relying on unattended timing.
