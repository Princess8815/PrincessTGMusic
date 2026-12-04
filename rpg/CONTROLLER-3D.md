# Experimental controller and WebGL graphics
This branch retains the original Canvas 2D renderer, movement/collision, world streaming, and save data. The new renderer loads pinned Three.js r180 from the bundled local vendor directory, builds a bounded local set of instanced meshes from the same tile data, and uses procedural models. Graphics/camera mode is a local browser preference. If WebGL2 or the dependency is unavailable, the game temporarily displays the original 2D scene with a visible diagnostic and retry. Camera preferences are not overwritten by a failure.

## Controls
- Left stick or D-pad: eight-direction movement relative to the active camera.
- Right stick: orbit and tilt; R3: cycle the three 3D perspectives. The keyboard V key (if unassigned) does the same. Direct camera buttons appear on the HUD and in Options; Classic remains an explicit option.
- RT/R2: interact/fight; LT/L2: use selected hotbar item.
- Menu/Options: options; View/Create/Share (standard browser mapping): map.
- A/Cross: inventory in world, select in menus. B/Circle: back or dismount.
- LB/RB or L1/R1: hotbar outside menus; cycle map/inventory/skills/quests/messages/forecast/crafting/options inside menus. A sticky, clickable tab strip shows the current page. In service menus, switch focus between controls and item grids.
- X/Square: switch tool outside menus, contextual actions in inventory/bank, rotate furniture in placement cursor.
- Y/Triangle: quick eat in world, buy/sell/withdraw/deposit maximum available and fitting quantity in the general store/bank, or move a stack between hotbar and inventory.
- L3: switch combat target.
- Map/placement canvas: focus the canvas, A to enter cursor mode, stick to move and A to select; B to leave cursor mode.
- Keyboard and touch remain supported. Right mouse drag rotates 3D camera.

## Validation and limitations
Unit tests cover directional input, button indices, spatial focus, and camera geometry. Run `node --test tests/rpg-controller-camera.test.mjs` and `node run-tests.mjs unit`. Physical controller and browser/WebGL acceptance tests still need to be run. Some browsers only expose gamepads after the first input, and nonstandard mappings are not assumed safe. Native browser confirmations and free-text fields still require keyboard/mouse or platform support. Procedural meshes are a first 3D art pass, not full parity with every existing 2D effect; Classic remains available. Test with an admin test character to avoid modifying live progress.
