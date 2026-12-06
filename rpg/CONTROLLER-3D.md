# Experimental controller and WebGL graphics
This branch retains the original Canvas 2D renderer, movement/collision, world streaming, and save data. The new renderer loads pinned Three.js r180 from the bundled local vendor directory, builds a bounded local set of instanced meshes from the same tile data, and uses procedural models. Graphics/camera mode is a local browser preference. If WebGL2 or the dependency is unavailable, the game temporarily displays the original 2D scene with a visible diagnostic and retry. Camera preferences are not overwritten by a failure.

## Controls
- Left stick or D-pad: eight-direction movement relative to the active camera.
- Right stick: orbit and tilt; R3: switch between first-person (default) and third-person. The keyboard V key (if unassigned) does the same. Direct camera buttons appear on the HUD and in Options; Top-down selection is disabled; the original 2D renderer is used only as an automatic error fallback.
- RT/R2: interact/fight; LT/L2: use selected hotbar item.
- Menu/Options: options; View/Create/Share (standard browser mapping): map.
- A/Cross: inventory in world, select in menus. B/Circle: back or dismount.
- LB/RB or L1/R1: hotbar outside menus; cycle map/inventory/skills/quests/messages/forecast/crafting/options inside menus. A sticky, clickable tab strip shows the current page. In service menus, switch focus between controls and item grids.
- X/Square: switch tool outside menus, contextual actions in inventory/bank, rotate furniture in placement cursor.
- Y/Triangle: quick eat in world, buy/sell/withdraw/deposit maximum available and fitting quantity in the general store/bank, or move a stack between hotbar and inventory.
- L3: switch combat target.
- Map/placement canvas: focus the canvas, A to enter cursor mode, stick to move and A to select; B to leave cursor mode.
- Keyboard and touch remain supported. Right mouse drag rotates the 3D camera. Mobile players use independent MOVE and LOOK sticks, with dedicated gameplay actions in either orientation.

## Validation and limitations
Unit tests cover directional input, button indices, spatial focus, and camera geometry. Run `node --test tests/rpg-controller-camera.test.mjs` and `node run-tests.mjs unit`. Physical controller and browser/WebGL acceptance tests still need to be run. Some browsers only expose gamepads after the first input, and nonstandard mappings are not assumed safe. Native browser confirmations and free-text fields still require keyboard/mouse or platform support. Procedural meshes are a first 3D art pass, not full parity with every existing 2D effect; The automatic 2D fallback remains available. Test with an admin test character to avoid modifying live progress.

## Staff world developer mode
The editor operates inside the outdoor world rather than a separate map screen. It works on live or test characters for verified owner/admin accounts. Enter on safe outdoor ground when no combat, mount, active work or modal is present. The normal simulation and character autosave stop; the world layout is saved separately. Exit after editing reloads the last character save and published layout, preventing editor movement or resource changes from leaking into character progress.

- Enter: F8, Developer mode button, or hold LB/L1 and press Menu/Options.
- Move: WASD or left stick; aim: right mouse drag or right stick.
- Fly: double A/Cross, double G on keyboard, or Fly button. Hold A/Cross or Space to ascend; hold B/Circle or Shift to descend.
- LB/RB, mouse wheel, or [ / ] cycle the category/asset hotbar with wraparound. Y/Triangle or Enter opens the category/selects its asset.
- RT/R2 or E picks up an existing asset or cancels the held selection. LT/L2 or Q places it. Left click picks up or places depending on whether an asset is held.
- X/Square or Delete removes the targeted/held existing asset; R or View returns to categories.
- Green footprint: valid placement. Red: invalid. Yellow: front/primary entrance. Blue: additional entrances.
- Publish layout button or hold View and press Menu publishes the shared layout. Use Discard / exit to discard unpublished edits. A revision check prevents overwriting another staff member's layout.
- Existing buildings keep their initial locations. Personal farm assets, quest rewards, lodestones, and pickups are not shared editor assets. New generic building presets are exteriors; moving existing service buildings preserves their existing door links. Mines need a dry hillside approach.
- Deploy the branch's updated `security/firestore.rules` to enable layout publishing. If the layout cannot be read, the editor is preview-only and will not overwrite remote data.

Run `node --test tests/rpg-world-assets.test.mjs` for regression tests. Browser/WebGL and physical controller checks are still required before merging.
- Rotate the held asset 90 degrees with R3/right stick click, T, or Rotate 90°. Building footprint, portal links, and return coordinates rotate together; mines default to automatic hillside alignment until manually rotated.
- Paths category: dirt, gravel, cobblestone, brick, sandstone and wood plank paths. Each tile conforms to the exact terrain mesh, including slopes, without changing the ground or collision. Place repeatedly with LT/Q or left click; pick up and remove like other assets. Water and existing bridges remain protected, and paths do not make unwalkable cliffs climbable. Only the affected path mesh is rebuilt.
- Firestore layout edits already support these new fields. Deploy with `firebase deploy --only firestore:rules` from the repo root.
- Developer hotbar: L3, View, Tab, Escape, R or Back to categories returns directly to the top category menu and clears the held selection. Y/Enter opens the selected category. F8 or Exit leaves developer mode. RT/E picks an existing targeted asset; missing a target never auto-selects a template. LT/Q requires a held asset.
- Flight is limited to 64 tiles above local ground. The camera can look up or down freely; H or Look down resets the view. Higher altitude expands the loaded terrain window incrementally. Terrain streams incrementally, distant water horizon and shadows are omitted in flight, and fine decorative grass is temporarily hidden. Ordinary ground-mode rendering is restored on landing.

## Shared landscaping
- Categories: Fences (4), Walls (4), Gates (2), Doors (2), Signs, Flowers (8), Plants (7). Existing path materials remain available for manual placement; generated outdoor roads are hidden, with bridges, private farm buildings, ponds and interior floors preserved. Existing staff-placed path edits remain intact.
- Place a fence or wall first, then target a straight segment with a gate or door respectively. The opening inherits the segment orientation. Removing or moving an opening restores its original fence/wall. Fences and walls automatically join adjacent matching segments.
- C, D-pad up, or Edit sign / membership lock opens sign text settings (up to 160 characters) or toggles a public/members-only gate/door. This also works on a targeted existing asset. Sign text is painted on the physical signboard; E/RT still reads it. Players interact with E/RT to open or close gates. Opening state is session-local; the published membership setting persists. Membership checks use the player's existing membership state and ordinary collision; this is not a new server-authoritative area entitlement.
- Hold LT, Q, or left mouse and move/drag the aim to paint successive tiles. Fence and wall strokes fill diagonal gaps and connect at corners. Existing assets move only once per pickup. Release to stop painting. Placement validation and the existing 4,000-edit layout limit still apply.
- Run `node --test tests/rpg-landscape-assets.test.mjs` to check landscaping logic. Full browser and physical controller validation are still required.


## Terrain brushes and cave authoring
- Terrain category: Mountain brush, Lower terrain, Water brush, Erase water. Select a brush and use C / D-pad up to set radius (1–8 tiles) and height strength (0.1–4). Hold LT / Q / left mouse to paint, release and repeat to build higher. Water keeps the first dab's level along a continuous stroke. Height and water brushes protect farms, bridge tiles, buildings and mine openings. The grass brush can repaint ordinary dry estate ground without replacing crops or structures. Published brush strokes replay with other shared world-layout edits; the existing 4,000-edit limit still applies.
- F7 / D-pad right or the Use mine entrance / ladder button travels through a custom mine connection within 2.5 tiles, without exiting staff mode. Walk or fly near the ladder or doorway first. Staff mode does not grant gameplay rewards or normal-player access to member-only areas.
- Excavations have irregular rims and layered rock faces. Custom underground floors now have rough continuous walls, a natural roof and an exit aligned to an actual rock wall. The ceiling is hidden in high developer flight to permit editing. The starter room must retain a wall suitable for the exit.
- Regression tests: `node --test tests/rpg-terrain-brush-caves.test.mjs`.
