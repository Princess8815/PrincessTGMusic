# Willowfin opening cinematic
The first movie is a pre-rendered 3D scene built with the game’s axolotl rigs. The movement lesson is a separate asset and takes place after character creation.

- Film source: `scripts/willowfin-opening-film.mjs`; individual shots can be viewed in `scripts/willowfin-opening-film.html?t=155.7` when the repo is served locally.
- `rpg/script/willowfin-opening-cues.mjs` contains the approved dialogue timings, in seconds, relative to the final audio mix. Camera cuts also use that timing data.
- To reproduce without spending any generation credits, pass the already approved expressive cast-and-effects MP3 to the offline renderer:
  ```powershell
  node scripts/render-willowfin-opening.mjs "path-to-approved-audio.mp3" "rpg/assets/tutorial/willowfin-arrival.mp4"
  ```
  The optional following arguments are absolute Chromium and FFmpeg executable paths. The renderer accepts frames only over a temporary loopback server. No credentials are required.
- Check the knock, doorway reveal, strawberry promise, carriage departure and end title. Confirm both H.264 and AAC streams, and run `node --test tests/rpg-willowfin-tutorial.test.mjs`. The caption fallback and Skip button must still lead to character creation.
