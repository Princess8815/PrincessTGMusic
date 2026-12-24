# PrincessTG Survival Progression (Fabric 26.4.1)

Server-only mod, using vanilla item carriers, vanilla interactions and vanilla text so existing Java clients and Geyser/Bedrock clients do not need a custom registry or resource pack. Applies only to players in Survival mode in the three vanilla game dimensions `minecraft:overworld`, `minecraft:the_nether`, `minecraft:the_end`; not the custom hub, Skyblock, playground, other dimensions or creative testing. Native Java/Bedrock control testing is still required before deployment.

## Skills and level requirements
Six separate skill XP balances saved per authenticated server player UUID (Floodgate users retain the server UUID used for their session). Attack, Woodcutting, Mining, Strength and Defence begin at level 1; Health starts at level 10 with exactly 1,154 XP. All cap at 120. Thresholds are exact RuneScape XP thresholds: floor(sum for n=1 to L−1 of floor(n + 300 × 2^(n/7)) / 4). Level 99 = 13,034,431 XP; level 120 = 104,273,167 XP. Base action XP is multiplied by 20 for meaningful server progression. Health gains 20 × min(60,10+hostile max HP) XP on legitimate melee kills and grants one half-heart per six levels above 10, up to 19 hearts total at level 120. Combat training style is selected via `/skills style attack|strength|defence` (default Attack), persisted per UUID, and earns 20 × successful hostile melee damage XP (1–12 base per nonfatal hit, 4 base on killing blow; total capped per hostile mob). Strength grants one additional melee damage point per twelve levels above 1, up to +9; Defence grants linearly up to 30% reduced damage from hostile attackers at 120 (no environmental/PVP immunity). Bonuses are transient named attribute modifiers, preserve vanilla equipment/potions, removed outside Survival, and never heal on level increase. `/skills` or `/ptgskills` shows each skill's level, total XP and next threshold. Attack/Strength/Defence XP comes only from legitimate successful direct melee hits on hostile mobs (including basic fists), directed to selected style, never PvP, armor stands or arbitrary clicks. Natural logs and ores/rocks award XP after a successful gated vanilla break. Level 1 oak can be punched; Mining requires a correct, unlocked pickaxe. Placed resource blocks may be removed without XP, including high-level building materials. Placement tracking is dimension-scoped and begins when the mod is installed; preexisting blocks and piston-moved blocks cannot always be proven player-placed.

| Tool material | Attack / Woodcutting / Mining level |
|--|--:|
| Wood | 1 |
| Bronze (smithing) | 5 |
| Stone | 10 |
| Copper (existing vanilla) | 20 |
| Iron | 20 |
| Steel (smithing) | 25 |
| Gold | 30 |
| Emerald (quest reward hook) | 30 |
| Mithril (smithing) | 45 |
| Diamond | 50 |
| Adamant (smithing) | 65 |
| Obsidian (minigame reward hook) | 70 |
| Runite (smithing) | 85 |
| Netherite | 90 |
| Titans (boss reward hook) | 99 |
| God (boss reward hook) | 120 |

Every sword, axe and pickaxe uses Attack when fighting. A locked tool executes the actual vanilla server attack path (including the player's trained Strength) with the player's main hand temporarily empty and equipment attributes refreshed, then restores the held item. The vanilla client's visual held-item swing/indicator can still display that tool; no client-side mod is required and the server damage, cooldown calculation, sweep, enchantments and durability behavior use the empty hand. Axes and picks use their gathering skill separately.

Natural tree levels: oak 1, birch 10, poplar 15, spruce 20, jungle 30, acacia 40, dark oak 50, cherry 70, mangrove 90, crimson 99, warped/pale oak 120. Nether-native trees use the same restrictions in the Nether. Mining natural rocks and ores progresses from stone 1, coal 5, copper/deepslate 10, iron 20, gold/emerald 30, lapis 35, redstone 40, diamond 50, obsidian 70, crying obsidian/ancient debris 90, amethyst clusters 99 and amethyst blocks 120. Vanilla Nether and End use the same progression; custom dimensions remain unchanged. Vanilla material/drop requirements still apply.

Server-only smithing recipe authoring can call `RewardGear.smithing(String tier,String kind)` to supply Bronze, Steel, Mithril, Adamant and Runite tools. They require level 5/25/45/65/85 and have durability 100/350/900/1700/1950 respectively. This hook cannot mint reward-only tools and does not grant items to players by itself; actual recipes are owned by the Smithing module. External cooperating drops can use `ProgressionMod.eligibleNaturalCopper(ServerPlayer,ServerLevel,BlockPos,BlockState)` before actual block break and award tin only after success; `isPlayerPlaced` fails closed if unavailable. Reward-only Emerald/Obsidian/Titans/God items have unique immutable server-side custom-data tier tags, visible names/lore and improved durability, damage and gathering speed atop vanilla item data components. A renamed vanilla sword does not become a special item. Actual quest/minigame/boss content is not fabricated; administrators can test the reward hook `/ptgskills grant <player> <emerald|obsidian|titans|god> <sword|axe|pickaxe>`, or integrate `RewardGear.reward(Tier,Kind)` in their authoritative reward logic later.

## Deliberate gold abilities
- **Gold Swipe:** Sneak + attack at full vanilla charge with Attack 30; successful damage against a surviving target holding an item drops its main-hand stack intact on the ground, where it can be recovered. The sword suffers 16 extra durability beyond the ordinary swing. No effect on a blocked/failed hit. No extra durability to normal attacks.
- **Tree Feller:** Sneak + use a natural log with the gold axe. A bounded connected-tree scan checks actual trunk, soil, canopy, construction claim authorization and every log, never loads unknown chunks, rejects player-placed trunks, forest junctions and ambiguous structures. Breaks the logs via vanilla player block-breaking so drops/events/protection remain intact, consumes the gold axe if one or more logs were actually felled. Does not remove leaves (vanilla leaf decay).
- **Midas Touch:** Sneak + use ordinary natural stone-family block with a gold pickaxe at Mining 30. Target transforms into one real gold block, entire pickaxe is consumed, no conversion XP. Persisted per-player 60 second cooldown limits renewable gold. Ore, containers, fluids, placed materials, unbreakable blocks and protected claims cannot be converted.
- Construction integration optionally invokes `com.ptg.construction.Claims.allowed(ServerPlayer,ServerLevel,BlockPos)`; if mod ID `ptg-construction` exists and the hook fails, all specials fail closed. Existing world border/spawn checks are also enforced.

## Saving, build and installation
The mod maintains `world/data/ptg_survival_progression.json` with an atomic temp-file replacement (every ten seconds if modified, graceful server stop, and immediately before spending Midas cooldown); corrupt existing data is not overwritten. It never directly updates the user's existing world or settings during build. Back up the world before installation. Build using official JDK 25/Fabric 26.4.1 with Gradle 9.8.0: `gradle --no-daemon --max-workers=2 build`. Install the jar only after review and live staging validation. No client download needed.
