# Axolotl Civilisation: server-verified beta gate

**Production status (Dec 20, 2026):** the normal Solo menu starts server-verified games at release 4a1ea36a. The existing Firebase city stays playable; it cannot send its earlier client-calculated points to the public board. Live QA used two disposable Firebase identities and posted genuine earned Prestige only to Easy. The score and test accounts were removed. The remaining sections record earlier development and verification gates.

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

## Normal Solo verification cutover

The normal City, Map, Dungeon, Reports, Alliance and Quests screens are the target. The smaller Verified screen is an integration test surface, not a replacement. Firebase backup snapshots preserve the old city but do not prove how any prior game progress was earned. Do not load those snapshots into ranked state or overwrite them during the cutover.

Current local groundwork: account-bound revision-safe command/session transport; isolated Chrome verified a lost result can be retried without paying twice. Server orders now cover ordinary NPC trades and arrivals, rotating hero recruitment, assignment, earned points and loyalty, chosen expedition/rival commanders, canonical dungeon/Barbarian starts, Age II quest grants and atomic Builder's Script debits. These changes are not the public cutover.

Implemented since the initial groundwork: the private preview activates the existing Solo Menu and actual City page using the staff-disabled NORMAL_SOLO_AUTHORITY switch, not a separate public route. Normal building, fields, quests and the Prestige tab run against the real command service in isolated Chrome; New Game, pause/resume, restore, account isolation and publication to Easy were exercised end to end. Research, training, hero and market dialogs, Alliance, controlled valleys and NPC city markers now have command adapters. Local-midnight daily rewards, ordinary recovery, Relief Station and town management have server-side tests.

Current local proof also covers the free Daily Wheel, atomic campaign-bound item grants, Trade Express and Dynamite, historic capital and Barbarian conquest, capture and release of mayors through the original Prisoners dialog, independently saved rival marches per city, and validated owned-item city teleportation with replay protection. Both Chrome save/verification fixtures passed against isolated storage. None of this activates normal Solo verification in production.

Current real Firebase preflight passed: two disposable test identities held independently saved games, direct client reads were denied, commands checked stale revisions and tolerated retries, and a real earned score posted only to Easy on the existing production API. The temporary public entry and both isolated test accounts and documents were removed. The expanded normal route still requires its release check. NPC expansion now runs on the server, and abandonment, Barbarian markers, incoming audio and Town Hall labels use the original city controls. No paid action was performed.

Release gate: same normal page and city layout, deterministic server order resolution and timing across every score-relevant action, protected ranked Firestore records, ability to start and continue without a second game menu, and a signed-in email-verified player can publish their verified total only to the matching difficulty. Verify two isolated accounts, current-user isolation, refresh/retry, cross-device, unchanged legacy save, full normal UI and production deploy. No paid action should be performed during testing.
