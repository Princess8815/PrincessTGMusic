# Axolotl Civilisation: server-verified beta gate

Offline Solo and its .axociv files are unchanged. The verified API never accepts a save file or localStorage snapshot. This branch exposes a test entry at pages/axolotl-civilisation.html?verified=1. It is not a public finished mode.

## Implemented

- Verified Firebase Auth identity, active-account checks and separate Firestore storage per UID. Clients are denied all direct access to the verified collection.
- Server-created starter state, resource accounting, construction/jobs, fields, research, training, pause, starter quests, food-charged dungeon marches, rival scouting and attacks, defenses, reports and alliance orders. Only explicit gameplay commands go to the API. A commit verifies the account and campaign versions; request IDs and revisions prevent replays and stale tabs from spending twice.
- Beta 1.0.0 and owner-only counts are prepared separately. The browser fixture uses the real command layer and in-memory documents, not production Firebase.

## Before the public beta

1. Port remaining gameplay families: full interactive map and territory, expansion and shared research across cities, heroes/mayors, commerce, and remaining progression. Any shared reward or purchase effect must be authorized and committed by the game service, not a save file.
2. Verify the staged service using real Firebase and two isolated verified test accounts: no direct Firestore client access, genuine cross-device continuation, account isolation, replay and stale revision behavior, timed offline jobs and raids, and the existing critical campaigns. Do not use real wallet currency to test paid orders.
3. The service is disabled unless CIVILISATION_VERIFIED=yes is explicitly configured. Do not publish the starter test as the complete game. Create a scoped release from current remote main after passing the gates; don't include unrelated RPG/audio work or new global paid SKUs. Apply only the needed Firebase and owner-count/UID presence changes (D1 migration 0006 if missing), verify the production URL, and keep offline saves non-transferable into verified gameplay.

Run the command tests with node --test workers/cd-store/tests/civilisation-verified.test.mjs. Run the Windows Chrome test with node tests/axolotl-civilisation-verified.browser.mjs.

## Original Solo account backups

The original game now has Save to Firebase and Continue from Firebase. Old portable files and compatible raw exports open in the original game. The private Firebase backup copies the complete campaign, including roads, plots, queues and resources; it does not grant verified progress. One verified account owns an isolated backup slot. Autosave is enabled in a tab after an explicit upload or cloud restore and stops on revision conflicts. No old save is deleted by this workflow. Firebase compiled the rules in dry-run; the original-game round trip was tested in Chrome with simulated storage, not against a live player account.
