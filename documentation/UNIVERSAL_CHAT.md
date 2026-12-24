# Universal Public Chat
This extends the existing moderated Cloudflare D1 chat Worker and Firebase-authenticated site/RPG widget. It does **not** broaden Firebase rules, share private/game system messages, or replace the existing RPG controls.
 
- Website and Axolotl RPG use the **same production Worker and D1 database**. New public messages are marked Website, Axolotl RPG, Minecraft or Discord; select visible sources in Chat Settings. Preferences are local to each signed-in account and shared between the website/RPG tabs. The current page determines the posting source for website/RPG; these labels are not privileged roles.
- Users re-accept updated cross-platform public chat rules. Older messages stay in their originating room and never get relayed retrospectively.
- Existing account status, verified email, screening (OpenAI), profanity/age filtering, reports, blocks, rate limits, staff holds, and chat mutes remain authoritative. Bridge users are assigned a stable opaque actor per authenticated platform identity and subject to the same Worker posting moderation. External platform identities are not automatically linked to Firebase accounts; if a user participates through an unlinked second identity, it has a separate mute/block record. No cross-platform private communications or account-link codes are included.
- A single Discord channel cannot enforce individual per-person Discord visibility choices; website/RPG filters and compatible Minecraft clients select sources locally. The Discord adapter should label source on every message and avoid bot messages and mentions.
- Relay messages are collected only after explicit consent and visibility. Bridge replies are always profanity-filtered and include no private profile/cosmetics, raw platform IDs, or Firebase credentials. Reported/held/rejected/deleted posts aren't newly delivered. A post already displayed on the external platform may remain there; users are warned before opting in.

## Staged deployment
1. Preserve the existing production database. Run the **additive** `workers/site-chat/universal-chat-migration.sql` against the existing `princesstg-rpg-chat` D1 DB (tables also included in fresh `schema.sql`). No historical records copied.
2. Deploy the updated Worker initially with `CHAT_UNIVERSAL_ENABLED=no` and existing production settings and keys unchanged; verify RPG chat still works. Use the established production Worker origin, `https://princesstg-rpg-chat.transgirl1991.workers.dev`.
3. Deploy the website client. The outer site bubble remains hidden until the production Worker returns an authenticated feed. Set `CHAT_UNIVERSAL_ENABLED=yes` only after migration and client/Worker compatibility checks. Both website and RPG users need to accept the new public rules; verify a private test account can post in both, filter each channel, block/report/mute, and that old posts do not cross rooms.
4. For Minecraft and Discord, separately configure distinct high-entropy Worker secrets `CHAT_MINECRAFT_BRIDGE_SECRET` and `CHAT_DISCORD_BRIDGE_SECRET` (at least 32 characters each) and provide each corresponding secret securely to its server adapter. Do not reuse the actor secret or expose it to clients. Do not combine direct Minecraft↔Discord and universal relaying concurrently; use the adapter's universal mode.
5. Test each adapter in a private authenticated test channel with no external user traffic. If rollback is needed, disable `CHAT_UNIVERSAL_ENABLED`; legacy production RPG feed remains available and website endpoint closes. Do not delete data.

## Server-side adapter contract
Separate per-platform credentials in the Authorization header. Browser Origin headers are refused. HTTPS only; do not follow redirects with a credential.

`POST /chat/bridge/publish` JSON, example:
```json
{"id":"a677e107-e2ff-4aa3-b417-af6681cb2e85","actorId":"746e5f34-f212-4a1e-9eec-8ecbf2650cd0","name":"Example Player","body":"Hello in public chat","acceptedRules":true}
```
Adapter must attest the platform identity and explicit versioned consent to the public cross-platform rules before accepting a message. Minecraft Java UUID v4; Discord decimal user snowflake (17–20 digits). For Bedrock supply `bedrock:<decimal XUID>` from the authenticated Floodgate API, never a claimed username or transient offline UUID. If the adapter cannot verify the identity, fail closed. Source and actor must **not** be included; source is derived from the dedicated secret, actor is a stable HMAC pseudonym. Message IDs are UUID v4; reuse the same ID for retries. User-provided display names are validated/screened or replaced by an opaque member label. 201 published, 200 idempotent retry, 202 held, 403 consent/mute, 429 rate limit, 503 retryable moderation outage. A successful held response is not visible and must not be locally re-posted as if accepted.

`GET /chat/bridge/feed` (no cursor) initializes at newest relay sequence, returns `{"messages":[],"cursor":"<opaque>"}`. Then `GET /chat/bridge/feed?after=<cursor>`:

```json
{"messages":[{"id":"a677e107-e2ff-4aa3-b417-af6681cb2e85","actor":"<opaque 40-character ID>","source":"website","name":"Member 123ABCD","body":"Hello in public chat","created":1798000900000}],"cursor":"17"}
```
Only consented visible messages, excluding the requesting adapter's own source, page size 100. Advance only after processing; store cursor and message IDs for retries/dedup and avoid publishing relay messages back. An approval receives its sequence at publication time, so late staff approvals aren't lost. Cursors are opaque; use response verbatim. Rate limit and back off on transport errors. Do not forward commands, DM, system messages, or account-link codes.
