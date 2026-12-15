# Community & Studio preview

This branch combines Friends, site chat, the separate Axolotl RPG 2.1.2 chat
room, and Member Voice Studio plus Local Music for Voice and Video Studio.
Production, the live wallet, standalone game branches, and the separate Suno
preview are not changed. The combined landing page is `/pages/community-preview`
on the `feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev` branch.

## Deploy only private services

- Friends: provision a sandbox D1 binding, execute
  `workers/social-preview/friends.sql`, then set the exact combined origin,
  tester UID allowlist, and enable flag in
  `workers/social-preview/wrangler.friends.toml`. Do not grant access publicly.
- Chat: follow [the chat preview setup](./global-chat-preview.md), using the
  combined branch origin. Site and RPG rooms do not share messages. They do
  share the latest accepted rules and account chat mutes. A mute prevents
  new posts, not reading or using the rest of the site or game.
- Voice: follow [the member voice setup](./member-voice-studio-preview.md) with
  the combined branch origin. The default is test audio and a test wallet.
  Do not point the preview to production credits or expose any provider key.

The same endpoint names appear in the standalone preview branches; deployment
of these configs switches those endpoints' accepted origin to **this** preview.
Do not reuse a production name, grant a public Firebase service role, or change
the live site to test this branch.

Game bans are separate sanctions, not the account's site status and not chat
mutes. The game-access enforcement prototype has its own branch and is not
enabled in this preview. Do not treat a moderation UI or client overlay as a
site-wide game ban until supported game server entry points enforce it and the
reason, duration, and scope are verified on the affected account.

## Two-account pass

1. In Friends, share a code between the two invited test accounts, send and
   accept a request, then remove it. Verify a third account can't see it.
2. From the site and RPG bubbles on separate pages, accept Chat Rules once.
   Verify a post in one room doesn't appear in the other, and its report keeps
   the correct room context. Check that opening RPG chat releases mouse
   capture and pauses gameplay; closing it collapses the bubble.
3. From a staff session, report-test a sample message, then use **Mute**,
   choose a reason and short duration and confirm. Verify the affected account
   sees reason, expiration and effects, can still read both rooms, and can
   still play. Test expiry on a fixture or use moderator Unmute.
4. In Profile, import a short WAV on this origin. Play and download the
   original, then find it in the eligible tools. Run a fixture voice quote,
   generate a tone, mix the WAV and download it. Imported originals never
   leave the device. Public sharing, radio and real member keys remain off.

## VS Code Live Server

Switch to `feat/axolotl-2-1-2-social-preview` and update the branch. Keep using
VS Code Live Server to serve the site. In the terminal at the repository root,
start the local test API (Node 22.13+ or Node 24):

```sh
node scripts/community-local-server.mjs
```

On the local home page, open **Community & Studio Preview**, or use
`pages/community-preview.html` on the same Live Server origin. The default test
account is Aqualily. To test two accounts at the same time, use a separate
browser tab and pick Flowey or Moderator there. Use the RPG link from that
page for the separate in-world chat. Your original browser profile and site
account aren't required for local test identities.

The API binds only to loopback port 8787. It uses the real Friends, chat and
member voice Worker handlers with synthetic accounts, a disposable in-memory
database and fixture audio. It never calls Firebase, Stripe, or ElevenLabs.
Restarting the API resets social activity and test credits. Imported Local
Music and manual Video Studio projects remain in the Live Server browser
origin; use the same hostname and port across the tools. Video Studio can
edit/export local media but real AI generation stays disabled in this mode.

## Floating chat bubble

Chat opens over the site or RPG, without changing pages. Drag the bubble to
reposition it. Keyboard users can focus it and use Shift plus the arrow keys.
Unread messages turn it green; a mention turns it red and shows an @ badge.
Rules appear when you first open a room until accepted. The settings gear
opens **View Chat Rules**, **Chat codes**, and appearance settings without
cluttering the feed. Use **Mention** in a message’s action menu, or type that
member’s displayed @ code. The built-in shortcuts include `#audio`, `#games`, and `#tools`.
External URLs remain blocked. Bubble appearance follows the account's tier:
basic presets are free, Flowey adds more preset colors, Aqualily adds RGB,
and Marina adds linear/radial gradients with up to four colors. Appearance is saved on this
device; alert colors always take priority.
