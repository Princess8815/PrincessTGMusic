# First Roots in Willowfin

The two short, captioned films are illustrated with the game’s character rig.
The movement demonstration uses the same first- and third-person camera poses
as the game. The game supplies captions and current keyboard bindings; the
films contain PrincessTG narration generated once in ElevenLabs from her approved saved voice. The game uses the baked-in audio and makes no speech API calls. The first film holds its last frame briefly so the closing line can finish. The original scene and frame generator are in
`scripts/willowfin-tutorial-film.html`. Serve the repo locally, open that
file, wait for `window.ready`, then call `window.frame(kind, seconds)`
(`arrival`, 0–22 seconds, or `movement`, 0–16 seconds). It returns a
base64-encoded JPEG suitable for an offline encoder.

## Preview checks
- Open Play Now with an unstarted test character. It should arrive in the
  starter farmhouse, preserving inventory, currency, and existing quests.
- Watch or skip the opening, finish character creation, then watch or skip the movement film and meet Marina outside. Check that mute, pause, and skip work and that music returns after narration. Till, plant, and water a plot.
  Check that Aqualily joins the conversation and that Quest Log gives the
  next objective. Reload and make sure the films and seed gift do not repeat.
- Cut wood, fletch, light a campfire, jump and use melee. The Old Fin quest
  must be complete before the fishing lesson. An already completed Old Fin
  quest is respected. The tutorial remains open after the first catch.
- Try Mayor's Cellar separately. Check matching key emblems, explore a dead
  end and a side puzzle, then try the five-by-five gate and the Rat King.
