# Game access sanctions preview
Use a separate Firebase emulator and synthetic test accounts only. No deployment or
existing account status changes. Owner-only rules restrict writes to regular
accounts, with a reason and bounded expiration. Rules use server time on every
protected operation. The client notice names the reason, end time, and effects.
No chat rule reads a game ban and no game rule reads a chat mute.

Coverage: the Sports page and Bowling browser UI show a blocking notice; rules
deny direct Bowling Career progress reads and Axolotl RPG account save reads/writes
while active. These rules do not govern Admin SDK/callable functions. Bowling
multiplayer callable routes, RPG exchange/reward Workers and other games still
need individual server-side coverage. Bowling local play and static game
assets cannot be secured against a signed-out player by client JavaScript.
Do not represent this preview as a blanket ban or deploy these rules until
completing a separate Firebase emulator rule suite and testing on test accounts.
