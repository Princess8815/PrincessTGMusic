# PTGInternet YouTube search

PTGInternet can play a pasted public video link with the official YouTube player, with no API key, RPG sign-in, or membership. The YouTube search page uses a separate Firebase callable to look up public, embeddable videos. It uses the existing verified RPG sign-in to prevent quota abuse, not YouTube OAuth and not a paid membership.

## Enable live search

1. Enable **YouTube Data API v3** in the live Google Cloud project used by the game. Create a dedicated API key restricted to **YouTube Data API v3**. Keep it out of client code, Git, logs, and chat.
2. Save the key as the Firebase Functions secret `YOUTUBE_DATA_API_KEY` (for example, using the interactive prompt from `firebase functions:secrets:set YOUTUBE_DATA_API_KEY --project music-and-poetry`). Do not paste the key into a shell command.
3. Deploy only the `rpgYouTubeSearch` callable from the RPG Exchange codebase. Check YouTube's privacy/branding requirements for the player-facing privacy policy before public rollout.
4. Test one query as a verified RPG user in the Live Firebase preview. Confirm that a guest can still play a pasted video link and B/Circle still closes the browser.

Search requests are explicit, with no search-as-you-type or pagination. The callable uses strict SafeSearch, a ceiling of eight results, a 15-minute in-memory cache, and transactional limits of 5 uncached searches per account and 90 total per Pacific day. It only sends the search text to YouTube, not the RPG account ID. Video owners can still prohibit playback in embeds.

References: [YouTube Data API authorization](https://developers.google.com/youtube/data/guides/authentication), [quota](https://developers.google.com/youtube/data/determine_quota_cost), [developer policies](https://developers.google.com/youtube/terms/developer-policies).
