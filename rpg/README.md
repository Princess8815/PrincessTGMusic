# Axolotl RPG
Open rpg/index.html through the local web server.

- index.html: menu markup and dialogs.
- styles/home.css: menu design and responsive layout.
- styles/village.css: scenery and animation.
- script/home.js: menu actions and browser-local settings.
- json/menu.json: menu configuration.
- images/: original vector village and character artwork.

No inline JavaScript or CSS. No external dependencies. Play Game opens the first playable map. Combat, account integration and persistent saves are not implemented yet.

## Audio
- script/audio.js: reusable Web Audio engine, independent music/effects channels, and menu sounds.
- script/village-music.js: original looping village composition (notes and chords).
- Volume preferences share the existing browser-local menu settings. Defaults: music 55%, effects 70%.
- Audio attempts to start as soon as the menu loads. If the browser blocks autoplay, the first click, pointer release or keypress retries playback. Audio suspends while the tab is hidden.
- No downloads or external audio libraries are needed. New game sound effects can use the same audio engine.

## First playable map
- json/maps/willowfin.json: tile rows, player spawn, and interactive objects.
- json/items.json: item names and icons.
- script/world.js: map loading, terrain, collision, and interaction queries.
- script/player.js: movement and direction.
- script/renderer.js: top-down Canvas drawing and camera.
- script/inventory.js: ten-slot inventory, selection, stacking and UI.
- script/game.js: screen lifecycle, keyboard input and game loop.
- styles/game.css: gameplay HUD and inventory.
Tile codes: G grass, P path, W water (solid), B bridge, T tree (solid), H house (solid), R rock (solid).
Walk with WASD or arrows, interact with E, select slots with 1–9 or 0. Inventory and position remain in memory when returning to the menu; refreshing resets this prototype.

## Northern farm
- json/maps/farm.json: separate 36 × 22 tile region joined to the north of the village at runtime.
- F = farmhouse footprint (solid), L = tall grass (walkable), S = sticks (solid). All new farm features are decorative; no clearing, harvesting, planting or house entry yet.
- Admin > Games > Axolotl RPG > Item Catalogue reads the same json/items.json used by the game. Categories and source are metadata, not gameplay mechanics. The admin interface is role-gated; runtime item definitions are public static assets, not secret data.

## Starter equipment
- script/tools.js: dedicated tool slot, T/click cycles Rusty Sword → Rusty Hatchet → Rusty Pickaxe → Rusty Hoe → Rusty Watering Can → Rusty Sword.
- Tool icons are in images/tools/. Definitions are in json/items.json and appear in the admin catalogue. toolType and tier identify future upgrade paths.
- Tools are permanent starter equipment and never consume inventory slots. They are displayed beside the player, but tool actions are not implemented yet.

## Player vitals
- script/stats.js: starting health and stamina are both 10/10. Includes bounded damage, healing, stamina spending and restoration functions plus HUD synchronization.
- No passive drain, regeneration, damage sources or death behavior yet. Walking and switching tools do not consume stamina.

## Tree variants and expanded inventory
- T = regular tree; O = oak tree. Both are solid, with separate treeType values for future harvesting. Existing tree positions are preserved.
- I opens/closes the shared inventory dialog. Three rows of ten, with the first row unlocked and mirrored in the hotbar. The other 20 slots are locked and cannot receive items. unlockNextRow() is available for future progression; no unlock method is exposed to players yet.

## Equipment inventory
- I opens equipment above the original 30-slot storage. Twelve gear slots: head, chest, legs, boots, gloves, offhand, ammo, sword, hatchet, pickaxe, hoe and watering can.
- script/equipment.js owns the loadout and slot compatibility; starter tools live here, and the T hotbar uses this same loadout. Click a tool in equipment to activate it. Armor/offhand/ammo start empty; equipping future drops and stat effects are not implemented yet.

## Tree harvesting
- tree-types.json defines 15 species, their unique tile codes, art, hardness and one-log drops. Only regular and oak are placed on existing maps. Regular trees drop Wood.
- Face an adjacent tree, select the hatchet with T and press E once per hit. Rusty strength is 1, default regular hardness is 3. Each hit costs 1 stamina; zero instantly resets to 10 during alpha. Felled tiles become grass and drop a collectible log. Boundary forest walls are protected.
- Admin → Games → Axolotl RPG → Tree hardness saves overrides to Firestore rpgTreeTypes. Deploy security/firestore.rules before using the editor. New world loads use server overrides or fall back to defaults if offline. Existing running worlds retain their initial hardness.

## Skills
- script/skills.js: eight skills, cumulative XP, levels, shared reward helper and K skills dialog. Health starts at level 10 with the exact cumulative XP required; all other skills start at 1 and zero XP.
- The first level costs 100 XP; each successive cost is ceil(100 × 1.1^(level−1)), accumulated across levels. Hover/focus/click reveals total XP and remaining XP. No arbitrary gameplay level cap (safe integer arithmetic limits apply).
- Tree definitions carry independent woodcuttingXp rewards, starting at 10 for regular and 15 for oak. XP is awarded once when a tree falls, not per hit or when collecting logs. Hardness overrides do not alter XP rewards.
- Only woodcutting is trainable for now. Skills persist in the current session, not across page refresh. Health level does not yet alter HP; other skills do not yet affect gameplay.

## Admin skill balancing
- Admin → Games → Axolotl RPG → Skill and XP settings: starting level, base XP, and whole-percent growth per skill, with calculated starting XP and next-level cost. Tree hardness editor also supports XP per felled tree (0 disables XP). Defaults remain unchanged. Public balance definitions are staff-writable only; existing hardness-only documents remain readable. Deploy updated Firestore rules. Settings are loaded once per fresh session; no account saves or individual player XP editor yet.

RPG admin controls are organized into Item Catalogue, Trees, and Skills & XP tabs. Tabs preserve unsaved form inputs when switching between sections.

## XP events and tree requirements
- Trees tab supports required Woodcutting level (default 1 for every species), independent of XP and hardness. Locked trees consume no stamina or hardness.
- XP Events tab starts/replaces/stops a global multiplier for a duration in minutes. The event is stored with a server timestamp, expires automatically, and applies through the shared XP award path. The game listens to event updates; offline or cached events are ignored.

## Paid trees and RPG saves
- Trees tab includes Paid plan required. Membership is read using the existing website membership logic, including staff free-plan preview and expiration. A denied hit displays the membership requirement and costs no stamina. All tree species default to free and level 1 until configured. Current alpha gameplay and private save contents are client-controlled; do not use them for real-money rewards or competitive leaderboards without authoritative server validation.
- Signed-in saves live at users/{uid}/rpgSaves/character. Guests save in browser localStorage. A 30-second timer saves changed progress, including tree state, skills, inventory, position and equipment. Save now and confirmed Reset RPG account are in in-game Options. Reset writes a new revision with null state to prevent an outdated tab from restoring old progress. Account and other site data are unaffected. Failed online loads do not start a new character over existing saves. Deploy updated Firestore rules before playing signed in.

## Player house
- The farmhouse door opens a separate 10×10 tile map (json/maps/house.json). Press E at the exterior doorstep or interior exit. One bed occupies two vertically adjacent, solid tiles. No sleeping effects yet. The same character and inventory are used in both scenes.
- Saves retain exterior tree/item state and the player's current map within the existing position object. Older saves without a mapId load outdoors. No new Firestore rule changes are needed for this feature.

## South Willowfin
- South village region is appended below the original map (no existing world coordinate shifts). Follow the southern path to the General Store, Blacksmith, Smeltery and Bank; E enters/exits each building and opens its station UI.
- Four individual 10×10 interior JSON maps and distinct furniture (counter, anvil, furnace, bank counter). Service definitions in json/services.json. Empty service interfaces only; recipes, items, trades and bank transactions are intentionally not implemented yet.
- Existing saves preserve world coordinates and now support each interior map ID. The hotbar is translucent while the inventory dialog remains opaque. No Firestore rules changes.

## Calendar and workers
Spring March 20 Year 1 at 6 AM; one active second equals one game minute, paused in dialogs, menu and hidden tabs. Sleep with E near bed restores full stamina at upcoming 6 AM. Exhaustion wakes at 70% maximum; 2 AM pass-out adds 70% maximum to remaining stamina, capped at maximum. Both wake beside the bed. Calendar stored in saved position, old saves default to start. Four named NPCs wander near their stations.

## Building hours
Admin → Games → Axolotl RPG → Buildings supports always open, scheduled hours (including overnight), and locked for each enterable building. General Store defaults to 8 AM–5 PM; others default to always open. The player's own calendar controls opening. Entry and service access are blocked when closed; exits and emergency return home are never blocked. Live Firestore schedules update online players. If unavailable, default or last received schedules apply. Deploy updated rules.

## Gregorian calendar and closures
Calendar epoch March 20, 2001 UTC; existing elapsed game days are preserved. Real Gregorian weekdays, leap years and Easter calculation. Building settings support closed weekdays, selectable US federal and common cultural/Western Christian holidays, optional observed federal days, and up to 40 custom annual MM-DD dates. Holiday closure overrides even always-open and overnight schedules; exits always work. Juneteenth observed federal dates start in 2021. Deploy rules.

## Area and world maps
Press M or Map in the HUD. Area map shows current outdoor district or current building interior, actual terrain, stations, visible objects and player position. World map displays all outdoor regions at a small scale with names and borders; inside a building, marker shows its outdoor entrance. Both pause the game and require no save changes.

## Message center and conversations
J opens the message center, with game notifications and NPC conversation history, in-game timestamps, unread count and filters. The latest 100 entries are saved with RPG progress and old saves without messages still load. E near an NPC opens a portrait dialogue window with selectable topics. Dialogue content lives in json/dialogues.json; NPC text is the fallback. The game pauses while either panel is open. Shops and workstations continue to use their separate service interface. Deploy updated save rules.

## Mining and Fletching
All existing outdoor R tiles are mineable Stone Rocks. Use T to select the Rusty Pickaxe (strength 1), face the rock and press E. Each hit uses one stamina and subtracts tool strength from hardness. Mining completion clears the tile, drops the resource and grants Mining XP via the global multiplier. Rocks and drops are saved separately from trees. Other ore definitions and their art exist but are not placed. Fletching starts at level 1; recipes are not implemented.

Admin → Games → Axolotl RPG → Resources now combines trees and rocks, with separate Trees and Rocks subtabs, shared Save button and existing tree overrides preserved. Rock hardness, Mining XP, level and membership settings use rpgRockTypes. Fletching participates in the Skills & XP editor. Deploy rules before using account saves and new settings.

## Western mines and production
West of Willowfin: tin, copper, iron, coal, stone and pine trees, with three miners. The original outdoor coordinates migrate by 24 tiles once; interiors are unchanged. Both maps show the new rectangular region. Renewable rocks and trees outside the farm reset at 6 AM (including partial damage); uncollected drops from respawned resources disappear. Farm resources persist. Max stamina is 50; new characters start full, old characters keep current stamina until sleep. Smelting uses Smithing XP; crafting and fletching are portable via C; anvil smithing is station-only. 18 bars including alloys, equipment excluding gold/silver/electrum, reusable knife requirements, and editable recipes under category tabs in Item Catalogue. Shop stock per character resets at 6 AM (knife 5, thread 100, bucket 5, leather 5). Provisional village coin prices and basic resource selling. Equipment can be swapped from inventory. Armor defense and bows are data only until combat. Deploy updated rules.

## Timed station production
Furnace and anvil use item catalogue then recipe detail with quantity, total ingredients and duration. Three real seconds per output item; queued batches complete individually, with atomic material consumption and XP only on completion. Move, interact, open another dialog, leave, or hide the tab to cancel; full inventory and missing ingredients stop the queue. Already completed batches persist. The character animates in-world while working. Unfinished jobs do not persist across reloads.

Equipment stats: Item Catalogue → Edit item → Equipment stats. Editable tool strength, farming capacity/radius, typed attack/defense bonuses, melee/ranged strength, magic damage, prayer, speed and level fields. Stat settings are separate from recipes. Existing mining/woodcutting use overridden tool strength. Combat and farming stats are data only for future systems. Radius 0 means the target tile only. Deploy rules.

Smithing now opens a material catalogue (including Misc), followed by the selected material's equipment and then recipe details. Both station catalogues use three full-width columns. Back navigation preserves the selected material. Misc catches smithing recipes without a recognized material prefix.

## Equipment and combat totals
Equip from inventory or double-click, unequip via selected equipment slot. Weapon slot (saved as sword for compatibility) accepts swords and bows; ammunition equips as a stack. Equipment swaps return the previous gear atomically; attack/defense level requirements checked at equip. Empty slots restore correctly; T cycles only equipped tools. Combat totals include the equipped weapon, armor, offhand and ammo once per slot (even when a gathering tool is active), with weapon attack speed shown separately. Gathering stats excluded from totals; item tooltips and selected-item panel show appropriate stats. No combat simulation yet. No rule changes.

Right-click an equippable inventory item to open its Equip action, or right-click worn gear to open Unequip. The menu uses the existing validated transfer handlers; keyboard context-menu key/Shift+F10 and Escape are supported. No save or rules changes.

## Combat and categorized catalogue
Item admin has Equipment, Resources and Misc tabs with subtabs. Bulk armor stat allocation preserves the requested total (chest 28%, legs 24%, shield 18%, head 14%, boots/gloves 8% each); other stats remain unchanged. Eastern Slime Meadow is appended without shifting existing coordinates. Ten passive level-1 slimes, five HP, respawn after ten active seconds. E/Space engages a nearby slime with the weapon selected; movement cancels. Weapon attack speed is cooldown in 0.6-second ticks. Style determines accuracy/max hit/damage reduction and earns 4 XP per damage; Health earns 1 XP per damage, with max health equal to Health level. Defeat returns home with full health and no item loss. Combat state/monsters are session-only; style persists in position. No new Firestore fields outside existing maps.

Bulk equipment editing also supports per-item values for weapons, tools, individual tool types, ammo, and armor level requirements. Boots and gloves receive equal weighted bonuses; rounding is distributed to the other pieces. Material-wide changes use the existing staff-only item stat documents.

Health regenerates 1 HP per 15 active seconds outside combat. Cooked shrimp heal 3 HP, cost 1 village coin and restock 10 each morning. Right-click food to eat or assign quick eat (Space by default). F uses the selected hotbar item. Options supports rebinding movement, menus, actions and all ten hotbar keys, with restore defaults. Bindings are browser-local. Defeat advances to next 6 AM with late-night stamina recovery, full health and distance-based coin penalty in live signed-in games.

Live signed-in defeat penalty: 1 Star Coin per four tiles of distance beyond the main village boundary (rounded up, cap 50 and current balance). A single Firestore transaction updates the wallet balance and next-morning save; the rules permit only this bounded owner debit, never credits, wallet creation, or transfers. Preview/guest sessions show the hypothetical loss without touching real coins. RPG remains client-authoritative in alpha, not an anti-cheat system. Rules must be deployed before live use.

## Monsters and areas
Monsters admin: create/edit definitions, aggression, attack, strength, defense, HP, max hit, cooldown, respawn, movement speed, aggression range, color and three appearances. Combat level uses 1 + floor(.30*(Attack-1)+.30*(Strength-1)+.25*(Defense-1)+.15*max(0,HP-10)). Names toggle in Options; red lower, yellow equal, green higher. Area editor includes five outdoor regions and five interiors. Staff can add/remove custom placements (existing authored terrain and entities protected), up to 150 per area. Resources outdoors only. Custom pickups persist as collected. Monsters reload on session start. Deploy Firestore rules before using admin editors.

Aggressive monsters can attack even when the player is not wielding a weapon, will pursue within their home leash, and interrupt production. Natural regeneration pauses while enemies are alerted. NPC wander points now shift with outdoor regions. Map editing does not delete bundled base map objects; only added placements can be removed.

## Persistent combat and practice
Star Coin HUD watches the signed-in user's wallet read-only. Movement no longer cancels combat: enemies pursue until their home leash is exceeded, then return. Weapon attacks require equipped weapon, range, clear path, ammo if needed and ready cooldown. Automatic mode waits until these conditions are met; manual mode uses each interact press. Optional monster equipment accuracy, damage and defense bonuses affect combat only. Three stationary training dummies in town never attack or die and award no XP or rewards; they display actual rolled damage and max hit in the screen center. Normal arrow consumption applies.

## Monster loot and recovery
Living monsters regain up to one-third of maximum HP per active second outside combat; defeat recovery clears remaining encounters. Loot tables are reusable, with weighted rolls (with replacement), guaranteed rows, no-drop rows, quantity ranges and AND conditions for skill level and completed quest ID. Eligible weights are renormalized each roll. Slimes default to one roll: village coins (65), shrimp (20), no drop (15). Loot drops on the ground for 120 active seconds, is collected with interact, and does not persist on reload. Full inventory leaves loot on the ground. Dummies never drop loot. Quest IDs may be registered, but there is no quest gameplay yet; conditions remain false until the player's completedQuests list is populated by a future quest system. No website Star Coins are awarded by loot.

Admin → RPG → Loot Tables lets staff create independent tables, edit entries and register quest condition keys; Monsters has a table dropdown and refresh button. Tables are staff-only writes and shared public read. Registering a quest key never awards completion. Changes require a new game session and deployed Firestore rules.

## Alpha 0.26: banking, life skills and first quest
Nearby pickups are automatic (35px), partially collected until inventory fills. Gear, tools, resources and food occupy individual slots, except regular wood/stone and currency. Bank holds 100 item types, stacks items, supports 25-slot expansions for 1,000/2,000/... Star Coins up to 500 slots. Paid expansion only on live signed-in accounts; wallet and capacity updated atomically. Old inventory stack excess moves into bank.
Fishing, Cooking and Firemaking skills: Old Fin's quest unlocks the rod; select with T and interact near water. Timing minigame requires 3 successful reels before 3 misses. Fish rules are weighted by region, time window, season, weather, level and difficulty; weather is deterministic by game time. Tinderbox from general store, select wood and use, interact with fire to cook. Admin life skill editor sets these parameters, cooking burn chance and XP, fire duration/XP. Cooking is currently instant per click in the campfire menu. Fishermen's Lost Rod: kill 5 meadow slimes, talk to Old Fin, enter dirt mound, fight Giant Slime, retrieve broken rod, talk, repair at anvil, return for rod and 1 QP. Dungeon loot is an at-risk pouch using inventory capacity and transferred on successful exit. Death/late-night collapse or reload forfeits the pouch and resets dungeon; original equipment/items remain (used food/ammo stays used). Slimes aggressive in dungeon, no respawns during a run. Boss slam damage/warning/cooldown configurable in monster editor; room and chest placements via area editor. Deploy rules. Browser and rules emulator tests still required.

Quest Log displays quest names only as red (unstarted), yellow (started), green (completed) buttons. Selecting a quest opens its start point and discovered first-person journal entries. Old Fin asks for some slimes, while the player's journal sets the five-slime objective. Area and world maps mark the actual quest-giver tile for unstarted (red) and started (yellow) quests only. Completed quests remain green in the Quest Log but have no map marker. No save-schema or Firestore changes.

Bank UI: separate storage/inventory slot grids, quantity 1/5/10/X/All, search, gear/resource filters, sort by bank order/name/quantity/category, item stat hover, right-click and Shift+F10 transfer actions. Deposit All deposits carried inventory (not equipped gear) and leaves anything that cannot fit; existing bank stacks have priority. Withdraw All transfers as many as fit. Bank capacity/pricing and save format are unchanged.

## Geography and regional weather
Existing five outdoor areas belong to Willowfin Region (Moderate). Geography assigns each area to a named climate region, with default water type and tile-level overrides for water. Fish eligibility uses climate, water body, Morning/Noon/Night, season, weather and Fishing level. Legacy fish definitions migrate to Moderate and approximate their old time window with time periods. Weather is simulated from the game calendar, climate, persistent daily fronts and local six-hour blocks; nearby areas in the same region share conditions, other regions have independent forecasts. Weather HUD has temperature (C), wind, humidity and next 72 game hours; outdoor rain, storms, snow, fog and cloud effects, with day/night shading. Rain makes the fishing minigame slightly easier; storm, fog and snow make it harder. No real-world weather API is used.

Admin → World Regions & Climate: create named regions, update climate, assign an area by selecting it or clicking the world map, classify area-default water, paint individual actual water tiles or erase overrides. All changes publish via a single staff-only geography document with revision conflict detection. Fish editor selects multiple climate types/water types/time periods/weather/seasons. Current forecast is deterministic and exact for weather conditions during each six-hour block; temperature varies within each block. No weather effects indoors.

## Character wardrobe and item art
Every catalogue item has an SVG image asset (including bronze equipment). Inventory, equipment, bank, production cards, held tools and ground pickups use these images. Axolotl player/NPC models share an updated opaque, outlined layered canvas sprite. The wardrobe in the house opens a live character editor with a one-time name, editable pronouns, custom colors, palettes, features and accessories; preview rotates, restore defaults resets appearance only, Save persists the design. Name cannot change on the same save; full progress reset creates a new character. Existing saves migrate to unnamed default appearance. Firestore rules enforce name immutability and require house location for appearance changes. Deploy rules before use.

Defeat debit fix: dungeon penalties use their outdoor entrance distance (at least 1); safe village and ordinary interiors still cost zero. Signed-in localhost sessions now use the explicitly selected Firebase environment: Live Firebase deducts real coins, emulator deducts test coins if a test wallet exists. Guest and other preview origins remain protected. The existing atomic wallet/save transaction and 50-coin cap are unchanged; no new Firestore permissions required.
