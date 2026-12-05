# Axolotl RPG

**A browser-based top-down RPG set in the village of Willowfin.** Explore a hand-drawn world of axolotl adventurers, harvest resources, craft equipment, battle monsters, complete quests, build your farm estate, and trade with other players — all running in a vanilla JavaScript client with Firebase for persistence.

> **Status:** Alpha 1.0.0 — playable and feature-rich, but gameplay balance, save behavior, and some advanced systems are still under active development.

---

## Table of Contents

- [Quick Start](#quick-start)
- [System Requirements](#system-requirements)
- [Project Structure](#project-structure)
- [Technology Stack](#technology-stack)
- [Architecture Overview](#architecture-overview)
- [Game Features](#game-features)
- [Firebase Setup](#firebase-setup)
- [Admin Tools](#admin-tools)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/princess8815/princesstg-creations.git
cd princesstg-creations

# 2. Install dependencies (site tooling and Firebase functions)
npm install
cd functions && npm install && cd ..
cd rpg-exchange-functions && npm install && cd ..

# 3. Start the local development server
node dev-server.js

# 4. Open the game
#    Navigate to http://localhost:8080/rpg/index.html
```

### Playing with Firebase emulators (optional, enables saves and trading)

```bash
# In a separate terminal, start the Firebase emulator suite
firebase emulators:start

# The game detects localhost and connects to emulated Firestore/Auth automatically
```

### Playing without Firebase

The game runs fully offline in any modern browser. Guest progress is stored in `localStorage`. Signed-in saves, the Grand Exchange, and Star Coin wallets require Firebase.

---

## System Requirements

| Requirement | Minimum |
|---|---|
| **Browser** | Chrome 100+, Firefox 100+, Safari 16+, Edge 100+ |
| **JavaScript** | ES2022 modules (`type="module"`) |
| **Display** | 1280 x 720 recommended; mobile landscape supported |
| **Input** | Keyboard (WASD / arrows), mouse, or touch (virtual joystick) |
| **Node.js** | 18+ (for local dev server and Firebase Functions) |
| **Firebase CLI** | 13+ (optional, for emulators and deployment) |

---

## Project Structure

```
princesstg-creations/
├── rpg/                          # Axolotl RPG game
│   ├── index.html                # Single-page game shell and all dialog markup
│   ├── script/                   # Game engine (pure ES modules, no bundler)
│   │   ├── game.js               # Screen lifecycle, input loop, game clock
│   │   ├── world.js              # Tile-based map loading, collision, interaction
│   │   ├── world-atlas.js        # 96×96 area streaming and region management
│   │   ├── renderer.js           # Canvas-based top-down drawing and camera
│   │   ├── player.js             # Movement, direction, animation state
│   │   ├── combat.js             # Tick-based combat, accuracy, damage rolls
│   │   ├── inventory.js          # 30-slot paged backpack with stacking
│   │   ├── equipment.js          # 12-slot gear loadout and tool cycling
│   │   ├── bank.js               # 100–500 slot bank with expansion purchases
│   │   ├── skills.js             # 11 skills with cumulative XP curves
│   │   ├── save-manager.js       # Firestore persistence and localStorage fallback
│   │   ├── calendar.js           # Real Gregorian calendar mapped to game time
│   │   ├── weather.js            # Deterministic climate simulation
│   │   ├── farming.js            # Crop planting, watering, growth and harvest
│   │   ├── construction.js       # Staged building projects with material costs
│   │   ├── livestock.js          # Animal purchase, feeding, breeding, riding
│   │   ├── grand-exchange.js     # Live buy/sell order matching via Firestore
│   │   ├── fishing.js            # Timing minigame with regional fish tables
│   │   ├── life-skills.js        # Cooking, Firemaking, Fishing, Fletching
│   │   ├── production-hud.js     # Timed furnace and anvil crafting queues
│   │   ├── dialogue.js           # NPC portrait conversations and topic trees
│   │   ├── quest-log.js          # Quest tracking, journal entries, map markers
│   │   ├── maps.js               # Area map, nearby 3×3, and zoomable world map
│   │   ├── audio.js              # Web Audio engine with music/effects channels
│   │   ├── character.js          # Wardrobe: colors, features, accessories, name
│   │   ├── admin-*.js            # Staff-only editors (items, monsters, areas, …)
│   │   └── home.js               # Main menu, options, changelog, settings
│   ├── styles/                   # CSS (no preprocessor)
│   │   ├── home.css              # Menu and village scene
│   │   ├── game.css              # Gameplay HUD, dialogs, inventory, services
│   │   ├── village.css           # Animated SVG village background
│   │   └── mobile.css            # Touch controls and responsive breakpoints
│   ├── json/                     # Static game data (no build step)
│   │   ├── items.json            # Complete item catalogue with equipment stats
│   │   ├── monsters.json         # Monster definitions, stats, appearances
│   │   ├── recipes.json          # Smithing, smelting, fletching recipe tables
│   │   ├── tree-types.json       # 15 tree species with hardness and drops
│   │   ├── rock-types.json       # Ore definitions and mining requirements
│   │   ├── dialogues.json        # NPC conversation trees
│   │   ├── services.json         # Shop, bank, smithy service definitions
│   │   ├── loot-tables.json      # Weighted loot rolls with quest conditions
│   │   └── maps/                 # Tile-based region and interior maps
│   │       ├── willowfin.json    # Starting village (expanded to 96×96 atlas)
│   │       ├── farm.json         # Northern farm region
│   │       ├── south-willowfin.json  # Shops and services district
│   │       ├── mines.json        # Western mines with ores and trees
│   │       ├── slime-meadow.json # Eastern combat training area
│   │       ├── house.json        # Player home interior
│   │       └── *.json            # Shop, bank, forge, blacksmith interiors
│   └── images/                   # SVG artwork (axolotls, tools, items, terrain)
├── security/                     # Firestore and Storage security rules
│   ├── firestore.rules
│   ├── firestore.indexes.json
│   └── storage.rules
├── functions/                    # Firebase Cloud Functions (newsletters)
├── rpg-exchange-functions/       # Firebase Cloud Functions (Grand Exchange)
├── firebase.json                 # Firebase project configuration
├── dev-server.js                 # Zero-dependency local HTTP server
├── tests/                        # Automated test suites
└── index.html                    # PrincessTG Creations homepage
```

---

## Technology Stack

### Client (Zero Dependencies)

| Layer | Technology | Purpose |
|---|---|---|
| **Rendering** | HTML5 Canvas 2D | Top-down tile-based world rendering with camera tracking, day/night shading, weather particles, and dungeon fog of war |
| **UI** | Native HTML `<dialog>`, semantic HTML5 | All game interfaces (inventory, bank, skills, quests, map, services, wardrobe) use accessible native dialogs with ARIA attributes |
| **Audio** | Web Audio API | Procedurally generated village music, positional sound effects, volume mixing — no audio file downloads for the soundtrack |
| **State** | ES module singletons | Game state lives in module-scoped Maps and objects; no framework, no virtual DOM, no reactive library |
| **Input** | KeyboardEvent, PointerEvent, Touch API | Desktop keyboard/mouse with configurable keybindings; mobile virtual joystick, touch buttons, and landscape enforcement |
| **Modules** | Native ES modules (`import`/`export`) | ~110 script files loaded directly by the browser — no bundler, no transpiler, no build step |
| **Styling** | Vanilla CSS | Four stylesheet files, CSS custom properties for theming, `@media` queries for mobile |
| **Data** | Static JSON | Item catalogue, monster definitions, recipes, maps, dialogues, and loot tables are plain JSON files served as static assets |
| **Art** | SVG | All axolotl characters, tools, items, terrain, and UI icons are hand-drawn vector graphics rendered at any resolution |

### Server (Firebase)

| Service | Purpose |
|---|---|
| **Firestore** | Player save data, Grand Exchange orders, skill balance overrides, loot tables, building hours, geography, XP events, Star Coin wallets |
| **Firebase Auth** | Player identity linked to the PrincessTG Creations website account |
| **Cloud Functions** | Grand Exchange order matching, newsletter delivery, audio processing |
| **Security Rules** | Row-level ownership, atomic wallet transactions, name immutability, bounded debit operations |
| **Emulators** | Full local development without touching production data |

### Development Tooling

| Tool | Purpose |
|---|---|
| **Node.js** | Local dev server, build scripts, test runner |
| **Firebase CLI** | Emulator suite, security rule deployment, function deployment |
| **Vitest / custom runner** | Automated tests for Firestore rules, game logic, map connectivity, combat modes |

---

## Architecture Overview

### Game Loop

```
game.js: requestAnimationFrame loop
  ├── controls.js       → read keyboard/touch/pointer state
  ├── calendar.js       → advance game clock (1 real second = 1 game minute)
  ├── player.js         → process movement, collision against world.js tiles
  ├── combat.js         → tick cooldowns, roll accuracy/damage, process deaths
  ├── npcs.js           → NPC wandering, interaction proximity
  ├── weather.js        → deterministic forecast from calendar + climate
  ├── tree-system.js    → track tree health, respawn timers
  ├── rock-system.js    → track rock health, respawn timers
  ├── pickups.js        → auto-collect nearby ground items
  ├── farming.js        → crop growth stages, watering, harvest readiness
  ├── livestock.js      → animal feeding, breeding timers, mount state
  ├── construction.js   → building progress, material consumption
  ├── work-queue.js     → timed furnace/anvil production
  ├── regeneration.js   → passive HP recovery outside combat
  └── renderer.js       → draw world, entities, effects, HUD to canvas
```

### Save System

```
save-manager.js
  ├── Signed in  → Firestore: users/{uid}/rpgSaves/character
  │                 Auto-save every 30 seconds on change
  │                 Atomic writes with revision conflict detection
  │                 Farm recovery snapshots for data protection
  │
  └── Guest      → localStorage: rpg-save
                    Same save format, same auto-save interval
                    No cross-device sync, no Star Coin transactions
```

### Map System

```
world-atlas.js
  ├── 96 × 96 area grid, each area is a tile-based JSON map
  ├── Areas stream on demand as the player walks between regions
  ├── Interiors are separate 10×10 maps entered/exited with E
  ├── Tile codes: G(rass) P(ath) W(ater) B(ridge) T(ree) H(ouse) R(ock) ...
  ├── Farm region resources persist; wilderness resources respawn at 6 AM
  └── Custom admin placements overlay the base authored maps
```

---

## Game Features

### Core Gameplay
- **Exploration** — continuous world atlas with villages, farms, mines, forests, cities, and dungeons
- **Skills** — 11 trainable skills: Attack, Strength, Defense, Health, Woodcutting, Mining, Smithing, Fishing, Cooking, Firemaking, Construction (Fletching data-only)
- **Combat** — tick-based melee and ranged combat with accuracy rolls, damage calculations, attack styles (Attack/Strength/Defense), and automatic or manual modes
- **Crafting** — smelting ores into bars, smithing equipment at the anvil, fletching at portable stations — all with real-time production queues
- **Quests** — multi-step storylines with journal entries, NPC dialogues, dungeon crawling, boss fights, and quest-point rewards

### Progression
- **Equipment** — bronze through steel tiers with attack, defense, and tool stats; upgradeable gathering tools
- **Farming** — 250 crops with seasonal requirements; purchase land parcels, plant, water, and harvest
- **Livestock** — chickens, cows, horses; feeding, breeding, stat inheritance, and horse riding
- **Construction** — build rooms, furniture, and multi-story homes on your farm estate
- **Banking** — expandable personal bank with sorting, search, and stat tooltips

### World Systems
- **Calendar** — full Gregorian calendar with seasons, day/night cycle, NPC schedules, and holiday closures
- **Weather** — deterministic regional simulation affecting fishing, visuals, and ambient effects
- **Economy** — village shops, NPC services, Grand Exchange live trading, Star Coin premium currency
- **Lodestones** — 20 discoverable fast-travel points across the world
- **Dungeons** — timed runs with boss mechanics, at-risk loot pouches, difficulty modes, and completion records

### Social and Administrative
- **Admin panel** — staff-only editors for items, monsters, areas, skills, loot tables, building hours, geography, and XP events
- **Membership** — optional paid tier gates certain tree species, dungeon access, and GE slots
- **Feedback** — in-game feedback button for alpha testers

---

## Firebase Setup

### 1. Create a Firebase project

```bash
firebase login
firebase init firestore functions
```

### 2. Deploy security rules

```bash
firebase deploy --only firestore:rules,storage
```

> **Important:** Deploy rules before any signed-in gameplay. The rules enforce save ownership, wallet transaction bounds, and name immutability.

### 3. Deploy Cloud Functions

```bash
# Grand Exchange order matching
cd rpg-exchange-functions && npm install && cd ..
firebase deploy --only functions:rpg-exchange
```

### 4. Configure Firestore indexes

```bash
firebase deploy --only firestore:indexes
```

The composite indexes in `security/firestore.indexes.json` are required for Grand Exchange queries and admin lookups.

### 5. Local development with emulators

```bash
firebase emulators:start
```

The game auto-detects `localhost` and routes to the local Firestore and Auth emulators. Test characters on emulators never affect production data or real Star Coin wallets.

---

## Admin Tools

Staff accounts (configured in Firebase Auth custom claims) unlock the admin panel inside the game's Skills dialog. Available editors:

| Editor | Purpose |
|---|---|
| **Item Catalogue** | Equipment stats, recipes, categories, SVG art for every game item |
| **Trees & Rocks** | Hardness, XP rewards, level requirements, membership gates, respawn |
| **Skills & XP** | Starting levels, base XP, growth curves per skill |
| **Monsters** | Stats, aggression, appearances, spawn config, combat levels |
| **Areas** | Custom entity placements (up to 150 per area), resource positioning |
| **Loot Tables** | Weighted drops with quantity ranges, quest conditions, guaranteed rows |
| **Building Hours** | Open/closed schedules, holiday closures, overnight operation |
| **Geography** | Climate regions, water classification, fish eligibility rules |
| **XP Events** | Global multiplier with server-timestamped duration |
| **Life Skills** | Fish rules, cooking burn chance, fire duration, farming parameters |

All admin changes write to Firestore staff-only documents and take effect on the next game session (or live for XP events and building hours).

---

## Development

### Local server

```bash
node dev-server.js
# Serves the entire repository at http://localhost:8080
# No build step — edit any .js, .css, or .json file and refresh
```

### Adding a new item

1. Add the item definition to `rpg/json/items.json`
2. Place the SVG icon in `rpg/images/items/`
3. If craftable, add recipes to `rpg/json/recipes.json`
4. If a monster drop, update `rpg/json/loot-tables.json`

### Adding a new map area

1. Create `rpg/json/maps/your-area.json` with tile rows and spawn points
2. Register the area in `rpg/script/world-atlas-data.js`
3. Add area-specific logic in a new module or existing expansion script

### Code conventions

- **No dependencies** — the game client uses zero npm packages
- **No build step** — every `.js` file is a native ES module loaded by the browser
- **No inline scripts** — all JavaScript is in external module files
- **Accessible markup** — ARIA labels, roles, and live regions on all interactive elements
- **Mobile-first responsive** — landscape enforcement with virtual joystick for touch devices

---

## Testing

```bash
# Run the full test suite
node run-tests.mjs

# Firebase rules emulator tests (requires running emulators)
firebase emulators:exec "node run-tests.mjs"
```

Test coverage includes:
- Firestore security rules (read/write permissions, atomic transactions)
- Map connectivity and tile validation
- Combat damage calculations and accuracy formulas
- Inventory stacking and equipment swap logic
- Save format compatibility and migration
- Construction blueprint requirements

---

## Deployment

### Static site (game client)

The game is a static site. Deploy to any static hosting provider:

```bash
# Firebase Hosting
firebase deploy --only hosting

# Or any static server — just serve the repository root
# The rpg/ directory is self-contained
```

### Cloud Functions

```bash
firebase deploy --only functions
```

### Environment

No environment variables are required for the game client. Firebase configuration is embedded in the auth module. Cloud Functions use Firebase-managed environment configuration.

---

## Contributing

1. **Fork** the repository and create a feature branch
2. **Test** your changes with the Firebase emulator suite
3. **Follow** the existing code conventions (no bundler, no framework, semantic HTML)
4. **Document** new features in the game's README and changelog
5. **Submit** a pull request with a clear description

Please use the in-game Feedback button to report bugs during alpha testing.

---

## Credits

- **Creator:** PrincessTG
- **Art:** Original SVG illustrations (axolotls, terrain, items, UI)
- **Music:** Procedurally generated village soundtrack via Web Audio API
- **Voice:** PTG Voice Engine for indexed commander recordings
- **Website:** [princesstg-creations.com](https://princesstg-creations.com)

---

## License

All rights reserved. This project is the creative work of PrincessTG. Source code is available for educational reference and contribution under the terms established by the repository owner.

Create New File
Ctrl⌫Reject
Ctrl⏎Accept


