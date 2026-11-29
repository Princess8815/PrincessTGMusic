# Testing from the repository root

Use Node 24.12+ for the site and Java 21+ for Firebase emulators.

## Unit and integration tests (no emulator)

```cmd
node run-tests.mjs
```

The runner explicitly discovers *.test.mjs, *.test.cjs and *.test.js files under tests/ and workers/cd-store/tests/. It does not accidentally execute RPG browser scripts or generated dist files. It propagates failures and clearly reports the separate emulator suite.

## Firestore RPG save rules

Install the same compatible dependencies used in the rules CI workflow (no changes to the existing lockfile):

```cmd
npm install --no-save --package-lock=false firebase@11 @firebase/rules-unit-testing@4 firebase-tools@14
```

Run the rules test against a local emulator only:

```cmd
npx firebase-tools emulators:exec --only firestore --project demo-axolotl-rpg "node run-tests.mjs rules"
```

To run both suites with a single command after installing the dependencies:

```cmd
npx firebase-tools emulators:exec --only firestore --project demo-axolotl-rpg "node run-tests.mjs all"
```

No live Firestore writes, Worker deployment or Stripe credentials are required by these commands. Do not use a live project for emulator tests.

## Individual tests

```cmd
node --test workers/cd-store/tests/checkers.test.mjs
node --test workers/cd-store/tests/orange-knock-down.test.mjs
node --test tests/owner-code-ui.test.mjs
node --test tests/reef-collection.test.mjs
node --test workers/cd-store/tests/store-recovery.test.mjs
```

The Orange campaign test reports the exact level if a sampled solution or throw-limit assertion fails. It does not relax the game's throw budgets.
