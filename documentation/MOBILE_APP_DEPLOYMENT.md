# PrincessTG mobile web app: release checklist

Branch: `mobile-app`. This is an installable progressive web app (PWA), not a native Android/iOS store package. Do not merge to main or connect a preview to a production domain until approved.

## Automated checks
- Run `node run-tests.mjs` from the repository root.
- Run Firestore rules regression with the emulator using the command in `documentation/TESTING.md`.
- Run `node build-site.cjs cloudflare`. Confirm `dist/app.html`, `dist/site-sw.js`, `dist/site.webmanifest`, both PNG icons, `dist/push-admin.html`, and `dist/script/mobile-player.js` exist. Backend source and security rules must not be published.
- Review the draft PR's latest head checks. No merge is required to run tests.

## Firebase and preview deployment (project owner)
1. Use a checkout of the branch, not main. Set the Firebase project explicitly to `music-and-poetry` only when ready to deploy real callable functions. Run `firebase login` if needed and `firebase projects:list` to confirm access.
2. Confirm Firebase Cloud Messaging API is enabled, web push certificate matches the existing public VAPID key, billing is active for Functions, and the Firebase project has an authorized HTTPS preview domain for login.
3. Install the isolated backend dependencies: `npm --prefix push-functions install`. Run `node --check push-functions/index.js`. Deploy only the push codebase using `firebase deploy --only functions:push --project music-and-poetry`. Verify registerPush, getPushPreferences, unregisterPush and sendPush in us-central1. Do not redeploy unrelated functions. The explicit pushDevices Firestore rule is deny-only; review the branch's full rules diff before deploying `firebase deploy --only firestore:rules --project music-and-poetry`.
4. Verify the Cloudflare Pages preview uses this branch, build command `node build-site.cjs cloudflare`, output directory `dist`. Do not change the production branch or attach a production domain.
5. On the HTTPS preview, verify the app manifest, app icon, service worker scope and status, JS MIME types, and redirects from /app.html to /app if applicable. Keep production deployment separate.

## Device acceptance tests (release gates)
- Android Chrome and desktop Chrome/Edge: install from the browser; reopen, navigate between Home, Music, Playlists and Games; verify touch controls and screen layout.
- iOS Safari: add to Home Screen, launch installed app, sign in, test playback and notifications. Web push requires a supported installed home-screen app; unsupported browsers should show a useful error.
- Sign in and play a catalog song and personal playlist. Test previous/next, pause, stop, shuffle, automatic next, navigating without interrupting music, lock-screen controls and background playback. Browser OS behavior may vary. Verify site reward behavior for online playback; offline listening does not promise a server reward.
- Download a small playlist with Firebase Storage audio. Confirm CORS allows downloads from the exact preview origin. Verify the entire playlist is reported saved, then enable airplane mode, close and relaunch the installed app, and play every track. Confirm removal, partial download recovery, and low-storage errors. Offline requires a previously initialized Firebase session and cached SDK; if verification fails, the library stays locked rather than guessing identity.
- Switch accounts on the same device. Confirm the old account's queue and offline library are inaccessible. Sign out while offline and online. Local encrypted storage is not DRM and cannot guarantee protection from a device owner with developer access.
- Test permission denied, notifications unsupported, no categories selected, opt-in, preference reload, category change, and disable. On account switch verify the prior browser token is revoked. Test foreground and background receipt, notification click/focus, and expired token cleanup. Use a separate Firebase test project or an isolated opted-in test audience before any broadcast to real users.
- Confirm an ordinary member cannot call sendPush or read/write pushDevices; an active owner/admin can open /push-admin.html. Staff composer is a broadcast to all devices opted into the selected category, not individual targeting. Never include personal membership/reward details in a broadcast.

## Rollback
Disable the Cloudflare branch preview or redeploy the last known-good preview commit; do not merge. If live push functions were deployed and rollback is required, disable broadcasts first, then redeploy the last known-good push codebase or remove only the new push callables after checking usage. Do not delete other functions or user data.

## Verification limits
Automated unit and rules checks cannot establish actual browser push delivery, Firebase Storage CORS, offline cold starts, or OS-level playback. These gates require owner access to the Firebase/Cloudflare configuration and real device testing.
