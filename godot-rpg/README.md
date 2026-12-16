# Axolotl RPG: Godot Windows preview

This is a separate Godot .NET port, not a wrapper around the browser game. The first playable slice uses the existing Willowfin Farm and farmhouse tile maps from the social preview at commit `4d9043a9`. The native scene starts in the farmhouse and covers stepping outside, meeting Marina, tilling, planting and watering. Native meshes are a first art pass, not an exact recreation of the browser artwork.

## Run the download

Extract the whole Windows x64 ZIP and open **Axolotl RPG.exe**. Keep the DLL/data folder alongside the executable. This unsigned preview does not require VS Code, Live Server, the Godot editor, or an account.

| Action | Keyboard and mouse | Xbox-style controller |
| --- | --- | --- |
| Move / look | WASD / mouse | Left / right stick |
| Doors, Marina and soil | E | RT |
| Jump | Space | A |
| Switch tool | T | X |
| Switch camera | V | R3 |
| Sprint | Hold Shift | Hold L3 |
| Release mouse | Esc | — |

Use the interact control next to the farmhouse door, then look for Marina and the marked practice plot. The quest status and active tool are shown in the HUD.

## Develop and verify

Open `project.godot` in Godot **4.4.1 .NET** with the .NET 8 SDK. Build with `dotnet build AxolotlRpg.csproj`. Run the scene with F6 or the project with F5. To run the end-to-end interaction smoke check, run `Godot --headless --path godot-rpg -- --smoke-test` from the repo root after building. Use the matching .NET Windows export templates and the **Windows Desktop** preset for exports. Files in `data/` are snapshots of `rpg/json/maps/farm.json` and `house.json`; when updating the snapshots, preserve portal and map coordinates and rerun the smoke test.

## Not ported yet

The story film, character creator, rest of the tutorial, combat, world streaming and full town are not in this prototype. There is no save persistence, sign-in, Firestore access, or membership handling. It cannot read or modify a live browser save. A later account milestone should preserve the existing Firebase user identity, start with read-only validation, and require browser/native save compatibility tests before writing shared saves or granting paid entitlements. Keep service credentials out of the Windows executable.
