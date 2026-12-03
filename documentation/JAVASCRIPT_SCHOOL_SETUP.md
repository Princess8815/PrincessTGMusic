# JavaScript School

The School hub lives under Games and More. Chess School keeps the existing course module, saved progress and diplomas, and the old chess.html#school URL redirects to the standalone school page.

Learn JavaScript includes ten lessons, four-question practice quizzes (75% pass), a scientific calculator project (16 operations, 29 randomized/boundary cases, all required) and a randomized 20-question final exam (80% pass). Guests may practice, but a verified account is required for saved grades and the diploma.

## Deploy and test

Deploy the frontend and the existing live CD store Worker from this branch. The new endpoint is /games/javascript-school. Existing Firestore rules restrict privateGames and diplomas to Worker writes; no new rules are necessary. The live Worker is shared with the store and games, so review and test before deployment.

From repository root:
```sh
node --test workers/cd-store/tests/javascript-school.test.mjs
cd workers/cd-store
npx wrangler deploy --config wrangler.live.toml
```

## Security and grading

The sandboxed iframe has allow-scripts only, no same-origin permission, no top navigation, popups, forms or downloads, an opaque origin, a restrictive CSP, and credentialless mode where supported. Student source is encoded into srcdoc and executed inside the frame. The parent never evaluates it and never shares Firebase tokens with the iframe. Drafts remain in account-scoped browser storage. Messages must match the current frame and correlation ID. CSP blocks external subresources and fetch/XHR, but this is not a hardened remote execution service: self-navigation can initiate a request, and infinite loops can hang a browser renderer. Do not add privileged actions to the message channel.

Calculator tests exercise the student's UI via button clicks, and the Worker recomputes the expected numeric results. The final exam and diploma are verified and saved by the Worker. Since the code is intentionally executed in the browser, a determined user could fabricate calculator test output; the diploma is a site learning achievement, not a tamper-proof credential. Student source is never executed by the Worker.

The collectible is stored at users/{uid}/diplomas/javascript and the awarded grade is shown on the diploma. Passing progress and diploma writes are atomic.
