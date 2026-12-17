# Axolotl RPG Windows Launcher

The download on the browser home screen opens a Windows version picker. It opens downloads in the user's default browser and does not run installers or update the game silently.

- **Godot C# Preview 0.1.0** is a separate native Windows x64 prototype through the first farm lesson. Pick the MSI or portable ZIP. The MSI does not auto-start the game; after setup, click **Play installed game** in the launcher or open **Axolotl RPG Preview** in Start.
- **Web Alpha 2.1.2** downloads the published browser preview branch. Extract it, then open `rpg/launcher/Start-Web-Preview.cmd` with Node.js installed. This is the full browser game, not native Godot. The local runner does not turn on live Firebase; existing local Firebase settings still apply.
- **Local 5502 snapshot** is for preview testing. With VS Code Live Server serving the checkout on 5502, run `rpg/launcher/Build-LocalWebSnapshot.ps1` after committing the desired preview changes. The ZIP is built from that exact commit; generated snapshots are ignored by Git. The standard branch download reflects what was pushed, not unpublished local changes.

The launcher refreshes the version list at startup. Published Godot releases must use tags `axolotl-godot-preview-X.Y.Z` with a Windows Setup asset. For local previews place the versioned `Axolotl-RPG-Godot-X.Y.Z-Setup.msi` in `rpg/downloads/local/` and run `rpg/launcher/Sync-LocalNativeVersions.ps1`. Adding a version to either source does not replace or install the launcher, and no downloaded installer runs automatically.

Rebuild the small, unsigned launcher using `rpg/launcher/Build-WindowsLauncher.ps1`. Its sources and supported download choices are in `AxolotlLauncher.cs`. Downloads can display the normal Windows warning for unsigned software.
