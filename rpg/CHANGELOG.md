# Axolotl RPG changelog

## Alpha 3.0.0 · Deep Mine preview

- The 100-floor Deep Mine includes depth-tiered puzzles, a separate floor key, varied terrain with parkour and waterways, and a boss every five floors.
- Floors 1–50 are free; floors 51–100 require membership. Secure expedition loot at an exit.
- The wiki includes Deep Mine monsters by floor, their built-in rewards, and any staff-configured bonus tables.

## Alpha 2.2.0 · Wiki & Roadmap

- Added a link to the Axolotl RPG wiki.
- Added the Planned updates log at the top left of the title screen, separate from past release notes.

### Planned for Alpha 3.0.0 · The Deep Mine

Not playable in Alpha 2.2.0. The plan is a 100-floor dungeon with free access to floors 1–50 and paid membership for floors 51–100, varied tunnels and caverns, occasional underground rivers and waterfalls, optional parkour, keys and tougher puzzles as you descend, and a boss every five floors. No release date is announced.

## Alpha 2.1.2 · Community preview

- Added the optional Axolotl RPG-only chat bubble in the private preview.
- The game pauses while chat is open. Posting requires accepting the current Chat Rules.
- Chat mutes affect posting only, not gameplay.

## Alpha 2.0.0 · The 3D World Update

### 3D world and exploration

- Rebuilt the overworld, interiors and dungeons with a locally bundled Three.js renderer, terrain-following paths, natural slopes, rock formations, trees, water and waterfalls.
- Added detailed buildings, signs, lighting, character animation, equipped armor and held items, including first-person hands and tools.
- First-person is the default perspective; third-person is available. Removed selectable top-down views and retained automatic 2D recovery if WebGL fails.
- Improved bridges, coastal terrain, mine entrances, terrain recovery and escape ladders. Jumping and sprinting use stamina; swimming is not yet unlocked.

### Controls and mobile gameplay

- Added Xbox and PlayStation controller navigation, camera-relative movement, independent camera aiming, item use and interaction controls.
- Added independent touchscreen movement and look joysticks, camera switching, jump, sprint, food and item controls. Portrait and landscape layouts are supported.
- Improved the HUD, minimap, quest markers, interaction indicators, skill guides and inventory navigation.
- Added adaptive graphics quality, streamed terrain and scenery, and a 30 FPS mobile rendering cap.

### Developer world editor

- Verified staff can edit the shared world in-game with flight, asset previews, rotation, placement, removal and drag painting.
- Added terrain brushes, fences, walls, gates, doors, signs, flowers, plants, buildings, resources and enemies.
- Added custom surface mines, excavations, underground rooms and tunnels, ladders, rails, mine carts and lanterns.
- Added revision-checked world layout publishing and retryable layout connections. Unsaved editor changes are not yet protected across browser refreshes.

### Farming and reliability

- Removed generated paths from the starter farm; the grass brush can repaint eligible dry farmland while protecting buildings, ponds and crops.
- Improved terrain and object collision, movement recovery, NPC movement, construction previews and furniture visuals.
- Retained existing character saves and progression. Added staff-only world layout publishing rules and raised the bounded mine-resource save limit to 200.
- Expanded automated coverage for cameras, controls, terrain, water, assets, caves, farming and save validation.

### Alpha testing notice

- This release remains an alpha. Report gameplay issues using Feedback. WebGL behavior, mobile devices, physical controllers and live save/publish workflows require in-game acceptance testing.

<details>
<summary>Alpha 1.0.0 · Previous release</summary>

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

- Axolotl RPG is still in alpha. Some features may be unstable or unfinished, and gameplay balance may change.
- You may encounter bugs or unexpected behavior. Please use the Feedback button to report any issues you find. Thank you for helping improve the game.

</details>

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
