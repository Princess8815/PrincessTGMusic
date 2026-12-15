# Starlight Member Voice Studio preview
Start from `index.html` in VS Code Live Server and select **Member Voice Studio**. The page includes instructions to create a restricted ElevenLabs key with Voices (read) and Text to Speech access and a credit quota. The member's key is read into the local Node process, never sent to PrincessTG or accepted by a browser form. The only value entered in the site is the terminal's one-time pairing code. Start the local connector with:

```powershell
powershell -NoProfile -File .\scripts\start-member-voice-studio.ps1
```

Stop the previous Node process on port 8787 first; leave Live Server open. Pass `-Origin http://localhost:5502` if that's the exact browser origin. Optional `-PreviewTier flowey` (also aqualily, marina, or bubbles) only applies to a Firebase-verified site owner, to test the member UX without buying a plan. Regular accounts get their own server-validated active tier. To test the free experience, use the same launcher without flags and sign in on the home page with a real, email-verified free account. Use a separate ElevenLabs test workspace if testing with the owner site sign-in; the studio will list whichever workspace you supply, not automatically connect the staff account.

All tiers must connect their own ElevenLabs API key. Free accounts can generate, play, and download MP3s. Flowey and above can use device-local voice presets without a site cap and export WAV mixes. Aqualily and Marina can also use approved, watermarked PrincessTG tracks. Audio downloads and mixes stay on the device. Text is sent to ElevenLabs for synthesis; ElevenLabs handles usage against the workspace attached by the member. There is no staff API or key as a fallback and no UI for anyone's credits. This preview uses Eleven Flash v2.5. Disconnect removes the key from the connection; stop the connector to end its process. A copied key can remain in the OS clipboard until replaced.

## PrincessTG music
Aqualily and Marina can select approved PrincessTG tracks if an approved-watermarked directory is configured. It is off by default. Set `MEMBER_APPROVED_MUSIC_DIR` to a private staging directory containing the manifest and verified artifacts described in [member music preview](../../documentation/member-music-preview.md). Files must match the approved SHA-256; originals aren't a fallback. WAV export preserves the pre-watermarked backing track in the mix and adds attribution metadata. The added metadata is not itself an audio watermark. Local tracks from My Profile work independently of the approved catalog.

## Before enabling public access
This is a device-local preview, not a hosted self-service account connection. Do not reuse the owner's subscription, ask customers to send raw API keys to PrincessTG, or route their requests through the staff studio. Confirm the supported hosted authentication method with ElevenLabs before public rollout, and test non-owner signup, own-workspace billing, credential removal, and tier changes using real accounts.
