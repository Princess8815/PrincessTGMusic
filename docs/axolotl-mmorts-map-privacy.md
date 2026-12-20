# MMORTS map and city visibility release requirements

- Never publish another player's city coordinates, garrison, buildings,
  production, or stockpiles in rankings, alliance directories, or player search.
  Public Prestige is opt-in and is separate from city data.
- Do not provide searchable city locations or an endpoint that enumerates them.
  Known coordinate navigation moves the map view; it does not disclose a city
  independently of the map's visibility rules.
- The shared-world server must enforce discovery/visibility for each signed-in
  player before returning map markers or scout intel. Apply the same visibility
  rules to map events, reports, alliances, and action responses. A hidden
  browser element is not protection. Do not reuse the Solo full-map response
  for a shared world.
- Before enabling multiplayer, verify with separate test accounts that an
  undiscovered city is absent from all other-account responses, without
  touching either player's private save.
