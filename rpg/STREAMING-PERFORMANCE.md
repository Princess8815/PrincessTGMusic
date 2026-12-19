# Web RPG startup and streaming verification

Based on main at 209836473ba4103afe37cf52a534694d8e33f952. No changes to saves or world simulation.

The web renderer previously disposed the outgoing terrain and rebuilt the static scenery every time the walking window changed. Keep recently used terrain, scenery and distant ground detached in memory, not in the draw list. Evict least-recently-used entries at bounded desktop/mobile limits. Edits and relevant revisions invalidate stale meshes; a parked chunk checks its own brush revision and updates its path on reentry. New outdoor desktop chunks are limited to eight on the first frame and three at a time afterward. The closest area is built first. Interiors keep their existing dispatch; flying and developer scenery do not use parked scenery windows. The patch is a construction/reuse change, not a reduction to the settled scene's visible detail.

Run from the repository root:
- node --test tests/rpg-streaming-cache.test.mjs tests/rpg-startup-settings.test.mjs
- node tests/rpg-streaming-cache.browser.mjs
- Set RPG_STREAMING_MOBILE=1 to exercise the low-memory renderer path.
- To compare with the old implementation, set RPG_STREAMING_BASELINE to a local copy of world-view-3d.js from the baseline revision.

Chrome/SwiftShader fixture: real farm renderer, same view and zoom on both revisions, at offsets of 0, 8, 0, 8, and 0 tiles. Each stop is allowed to settle. The first desktop draw built 64 terrain chunks before versus 8 after. The first eight-tile move built 8 in one frame before versus at most 3 in any frame after. The three warm stops rebuilt 24 terrain chunks and 3 scenery windows before versus 0 of either after; mobile rebuilt 21 terrain chunks and 3 scenery windows before versus 0 after. Settled draw-call and triangle counts matched at both positions. These are deterministic work counts, not FPS measurements.

Cold world initialization now starts independent settings reads in parallel, retaining the original apply/validation precedence and 11 total reads. With a 160 ms simulated SDK response, dispatch fell from five waves to two, and the request span fell from 1188 ms to 541 ms. A test holds the eight second-wave responses until all of their reads start and verifies the settings still take effect. Real signed-in loading, player-device FPS/long-frame timing, and larger traversal memory measurements still need field checks. Use the same hardware, spawn, graphics setting, and route for the first comparison before bringing the changes to the release branches.
