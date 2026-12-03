# Axolotl RPG changelog

## Alpha 1.0.0 · Farm Estates, Construction & Combat

Compared with Alpha 0.2.1 on main: 72 commits and 58 changed files before this release-notes update. This changelog focuses on RPG changes.

### Farm estate and agriculture

- Moved the player farm south to area 49,51. Purchase adjoining parcels with Village Coins and expand your estate.
- Expanded the crop catalogue to 250 crops, with seasonal growing requirements and new seed options.
- Added the Seed Maker for timed seed production and limited wild-seed starter access.
- Build chicken coops, barns and stables; purchase, feed, breed and raise livestock, upgrade housing capacity and ride mature horses. Horses inherit stats from their parents.
- Craft iron sprinklers at Smithing level 15 to irrigate surrounding 3 × 3 plots automatically.

### Construction and home customization

- Introduced the Construction skill, with staged projects, visible material requirements, hammer animation and XP awarded as materials are consumed. Paid membership unlocks skill progression.
- Added Willowfin Sawmill for log-to-plank conversion, iron nails in packs of ten and farm building plans. Planks occupy individual inventory slots; nails can also be smithed from metal bars.
- Added AxKEA furniture shop with ten rotating items daily, illustrated furniture, placement previews, rotation, repositioning and walkable rugs.
- Design modular rooms by choosing their wall entrances. Build Room and Kitchen at level 1, then construct individual kitchen appliances.
- Added second and third floors, south-facing balconies with live farm views, adjacent balcony connections and furniture lighting.
- Added higher-level blueprints for trophy rooms, workshops, aquarium rooms, studies, herb gardens, magical greenhouses, music rooms, personal dungeons and teleportation nexuses. Specialized room functions are still under development.

### Combat and exploration

- Added Willowfin Training Academy on the western road (47,49), with separate bronze, iron and steel knight sections and chances to obtain matching equipment.
- Added Mole's Hedge Maze in a mountain cave at 47,50. Navigate hedge corridors and fight the Giant Mole, which burrows and resurfaces elsewhere while retaining damage. Earn Mole Claws and low-tier loot.
- Added Manual Start combat mode: initiate fights yourself, then attack automatically without selecting new targets automatically.
- Added a gold home-direction indicator to maps; indoors it points toward an exit.
- Scattered mineable ordinary stones throughout safe outdoor terrain and refined woodland species and placements.

### Visuals and usability

- Added gradual day/night lighting, warm localized lights, dungeon visibility and animated water ripples.
- Improved terrain textures, redesigned mountain mine entrances and added distinctive academy and cave exteriors.
- Added critical health and stamina edge glows, improved construction previews and material counters, and expanded nearby loot collection.
- Integrated Construction into the standard skill menu and improved mounted interaction restrictions.

### Save protection and reliability

- Added account-scoped farm recovery snapshots and client/server checks against losing owned parcels, tilled plots, construction XP or material progress.
- Added a persistent feature-save namespace, save diagnostics and more targeted Firestore validation to reduce evaluation cost.
- Added compatibility handling for obsolete expansion blueprints, with refunds of consumed materials where applicable.
- Expanded automated coverage for construction, livestock, farming, maps, combat modes, maze connectivity and Firestore rules.

### Release notes

- This is an alpha release. Higher-level room utilities, visual rendering and gameplay balance may still require testing.
- Deploy the updated Firestore rules before releasing the new save format. The unrelated Orange Knock Down campaign replay test is temporarily skipped; other automated checks remain enabled.

<details>
<summary>Alpha 0.2.1 · Previous release</summary>

## Alpha 0.2.1

### Clover Farm and improvements

- Added Clover Farm in Fernwood, west of Willowfin Farm, with an enterable farmhouse and walkable, non-harvestable turnip, carrot, tomato and pumpkin fields.
- Added a separate cow barn and chicken coop. Chickens are level 1 and drop raw chicken, bones and feathers; cows drop raw beef and bones.
- Use an empty bucket near a living cow to obtain a bucket of milk.
- Added individual tile coordinates to the location HUD, maps and admin placement editor for precise building placement.
- Reduced default skill XP requirements by approximately 20% while preserving unlocks through level 120.
- Reduced unnecessary Firestore reads by loading RPG admin editors on demand and combining concurrent identical requests.

</details>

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
