# Axolotl RPG changelog

## Alpha 0.2.1

### Clover Farm and improvements

- Added Clover Farm in Fernwood, west of Willowfin Farm, with an enterable farmhouse and walkable, non-harvestable turnip, carrot, tomato and pumpkin fields.
- Added a separate cow barn and chicken coop. Chickens are level 1 and drop raw chicken, bones and feathers; cows drop raw beef and bones.
- Use an empty bucket near a living cow to obtain a bucket of milk.
- Added individual tile coordinates to the location HUD, maps and admin placement editor for precise building placement.
- Reduced default skill XP requirements by approximately 20% while preserving unlocks through level 120.
- Reduced unnecessary Firestore reads by loading RPG admin editors on demand and combining concurrent identical requests.

<details>
<summary>Alpha 0.2.0 · Previous release</summary>

## Alpha 0.2.0

Compared with Alpha 0.01 on main (base 6b2497d).

### World and exploration

- Expanded the overworld into a continuous 96 × 96 area atlas with regional terrain, streamed exploration and a detailed zoomable world map.
- Added Silverfin City, its Grand Exchange and shared bank, plus 20 total lodestones for discoverable fast travel.
- Added underground mines with multiple floors, new ore locations, continuous elevation, uphill movement and terrain shading.
- Reworked membership boundaries, fences, gates and shoreline blending.

### Quests and dungeons

- Added Mayor Maribel's rat quest, cellar keys, pipe puzzle and rat boss.
- Added the members-only Abyssal Mines with golem guardians, shield rocks, special attacks and the Abyssal King.
- Added easy, medium and hard dungeon modes, progressive unlocks, completion records and dungeon-specific rewards.
- Dungeon entry costs 10 stamina; dungeon mining does not consume stamina.

### Progression and economy

- Added permanent stamina upgrades from randomly obtained stamina shards and guaranteed dungeon-clear rewards. Each successive upgrade requires one additional shard.
- Added Village Coin pouch support and live Grand Exchange buy/sell offers with escrow, matching, partial fills, cancellation and collection. Four slots for free players; eight for members.
- Added Clover Farm chickens and Cedar the Carpenter's log-to-plank service.
- Added Teleport Home for 500 Star Coins, free for admins and owners. Sleeping restores full health and stamina.

### Combat and usability

- Added target switching, improved enemy selection, and use of equipped swords, hatchets and pickaxes without switching the active tool.
- Updated dungeon exits, boss hazard timing, graphics, audio and mobile interfaces.
- Expanded administrator test tools with item grants and skill testing; improved save diagnostics and resource caching.

### Alpha testing notes

Live trading requires the RPG exchange Firebase Functions and Firestore composite indexes. Terrain, trading and save behavior remain subject to alpha testing.

</details>
