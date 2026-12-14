# Axolotl RPG standalone playtest

These are separate product experiments. Never merge either branch into production main.
Both build from the same 3.0 game and share the console-oriented navigation.
The experimental entry is `/rpg/console.html` (Cloudflare serves `/rpg/console`).
The normal website game is not needed to start it. Run `node build-site.cjs cloudflare`
and serve the resulting `dist` on localhost for development.

## Playtest contract

- Xbox-standard controls: left stick or D-pad moves menu focus, A selects, B backs up.
  An on-screen keyboard handles account and character fields. Controller gameplay and
  reconnect use standard Gamepad API mappings; dual-controller ownership and native
  Xbox/PlayStation APIs are not included.
- Sign in against the same PrincessTG Creations Firebase project. Google pop-ups depend
  on the browser, authorized domains and provider; email/password is the playtest route.
  Real player passwords never belong in developer logs or fixtures.
- Progress is local and namespaced by the current signed-in account (or by guest).
  The playtest does not read or save the website character or use its Star Coin wallet.
  The live Grand Exchange and developer publishing are disabled.
- The membership screen reads the current site plan and can open the official website
  in the web/PC playtest. No checkout is implemented in the test app. Native storefront
  entitlements must be implemented separately, including renewals, refunds, unlinking,
  age/parental restrictions and revocation. Do not assume the web checkout is allowed
  in a Store submission.
- Audio and full-screen behavior remain browser-dependent in the web preview. PC build
  uses a desktop game window. Cloud/guest progress merging is not provided.

## Shipping gates

1. Test physical Xbox Series/One controllers and Windows Xbox controllers: cold boot,
   guest play, sign-in, character creation, disconnect/reconnect, sleep/resume during
   saving, 1080p/4K safe zones, text size, inventory, bank, trading screen boundaries,
   quests, magic, fishing, minigames, offline/reconnect and all confirmations.
2. Start [ID@Xbox onboarding](https://learn.microsoft.com/en-us/gaming/game-publishing/onboarding/overview).
   Choose a console-supported native runtime based on performance and input testing.
   The current HTML/Chromium playtest is not a GDK title and is not submitted for review.
3. Implement publisher account linking per [Xbox XR-013](https://learn.microsoft.com/en-us/gaming/gdk/docs/store/policies/xr/xr013)
   and do not store external account credentials in the native game. Integrate
   [GDK Commerce](https://learn.microsoft.com/en-us/gaming/gdk/docs/gdk-dev/pc-dev/tutorials/pc-e2e-guide/e2e-services/e2e-in-game-purchases)
   and server-verified entitlement/identity adapters. Test on approved hardware and
   pass the platform certification tests before using “Xbox compatible” for release.
4. Start the separate [PlayStation Partner process](https://sonyinteractive.com/en/news/blog/showing-your-game-to-playstation/).
   Confirm toolchain, platform identity, commerce policy, DualSense controls and
   certification independently rather than assuming Xbox work is sufficient.
