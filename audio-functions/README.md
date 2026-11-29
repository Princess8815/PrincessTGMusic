# Firebase audio migration

This branch keeps all existing `audio/filename.mp3` playlist keys. The public Firestore audioIndex collection stores playable URLs, while only the trusted backend writes to it. Existing MP3s are intentionally not deleted. Tokenized URLs are public to anyone who obtains them, just like the previous public GitHub MP3s; this is not DRM.

## Owner setup

1. Confirm the Storage bucket exists in Firebase console, and confirm its location. The Cloud Functions storage triggers must be deployed in a compatible location (default us-central1; adjust trigger region if required).
2. From a local checkout of this branch, install dependencies: `npm --prefix audio-functions install`.
3. Sign in to Firebase CLI and Google Cloud CLI with the project owner's account. Set up ADC with `gcloud auth application-default login` and `gcloud auth application-default set-quota-project music-and-poetry`. The account must have Storage and Firestore write access.
4. Deploy rules: `firebase deploy --only firestore:rules --project music-and-poetry`. Deploy only the new functions codebase: `firebase deploy --only functions:audio --project music-and-poetry`. No changes to newsletter functions are required.
5. Dry run: `npm --prefix audio-functions run migrate`.
6. Copy and index: `npm --prefix audio-functions run migrate -- --apply`. This is restartable and refuses to overwrite an existing object.
7. Test main player, individual song pages, album player and profile playlists from the branch. Test a new MP3 upload to Storage under `audio/` and confirm the corresponding audioIndex document appears; a song's lyrics and album assignment still come from the existing songs collection.
8. When ready, run `npm --prefix audio-functions run migrate -- --apply --complete`. This verifies indexed URLs accept byte-range streaming before enabling Firestore-only catalog mode. Test again before merging. Do not remove legacy files until all legacy player references have been audited.

## Rollback

Set audioCatalogConfig/migration.complete to false in the Firebase console to restore the combined legacy and cloud catalog. Revert the branch if necessary. The migration never deletes local audio or modifies existing song documents.

## Ongoing

Upload new MP3s under the exact `audio/` prefix with unique filenames. The trigger indexes them automatically; deleting an object removes its index. Restrict Storage write access to trusted administrators. Streaming, storage, Functions and Firestore usage may incur Blaze charges; configure a budget alert.
