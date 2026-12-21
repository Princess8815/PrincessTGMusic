# Public PrincessTG Radio API

Unauthenticated HTTPS metadata and now-playing for the already public PrincessTG radio catalogue.
Methods: GET, HEAD, OPTIONS. Wildcard CORS uses no credentials. It does not proxy audio, write to the database, sign URLs, or expose a private/callable endpoint.

- /api/radio/v1/stations: version and stations (id, name, trackCount).
- /api/radio/v1/now-playing?station=mix: station, serverTimeMs (UTC epoch milliseconds), slot (id, startMs, endMs, offsetSeconds), and track (id, title, artist, genres, durationSeconds, audioUrl).
- /api/radio/v1/catalogue?station=harbor-drive&q=rock&limit=25&offset=0: version, total, offset, limit, tracks. All query parameters are optional; limit is capped at 50.
- Additional car stations: harbor-drive, summit-sessions, grandtour-afterhours.

Catalogue entries must be in the first-party released lineup and public Firebase index. The on-air endpoint also honors tracks already in the live RPG schedule whose optional commercial release metadata is TBD; these do not appear on demand. The exact storage object must match the approved path. Restricted and future entries and existing admin off settings are excluded; station overrides may only reassign approved tracks. Live URLs are the original publicly published media links, not private keys. Shared stations use the RPG catalogue and broadcast clock, including its station IDs, DJ intros, funny ads, and scheduled Holiday programming. The three signature car stations remain independent. Assign a new ad once in `rpg/script/radio-station-ads.js`; use its measured seconds and a published `ad-*.mp3` asset. Each full music rotation carries its dedicated spot or the shared Axkea Assembly spot, never both. Other scheduled promos and commercial breaks are retained. Shared PTG stations use that assignment in both games; a car-station assignment plays in Sanctuary only. Ads, shows, and advance Holiday airings are never listed in the catalogue. If a scheduled track fails the public-media checks, the slot keeps its timing but returns no playable track. Starlight Radio uses the actual shared show schedule; the Episode 2 stream is returned only during its January 1 on-air windows and is not in the searchable catalogue. The in-process source cache expires in one minute; failures return 503 rather than reusing an old possibly revoked catalogue.

Local test from site root: node --test workers/radio-api/worker.test.mjs
Cloudflare configuration uses the dedicated v1 route only. From site root, review via npx wrangler deploy --dry-run --config workers/radio-api/wrangler.toml. Live deploy uses the same config without dry-run and requires the site's Cloudflare Workers deploy and zone-route permissions. No Firebase key, secret or binding is needed.
