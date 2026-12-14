# Axolotl RPG for Windows (playtest)
This branch creates an unsigned, portable Windows x64 desktop build. In GitHub Actions, select **Axolotl RPG Windows playtest**, then download and extract its artifact. If the artifact contains a second ZIP, extract that too. Keep the whole extracted folder and launch **Axolotl RPG.exe** from it.

To build on Windows with Node 22 and PowerShell: run `pwsh -File desktop/package-windows.ps1` at the repository root. The ZIP is written under `out/`.

The packaged game starts in its own window and reads bundled files through a loopback-only server on 127.0.0.1:47683. It uses the publisher's Firebase environment for account recognition; connectivity and a valid account are still required to sign in. Browser/desktop controller behavior is not evidence of console certification or native Xbox compatibility. This early unsigned package is not a Microsoft Store installer.
