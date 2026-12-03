# JavaScript School

The School hub lives under Games and More. Chess School keeps the existing course module, saved progress and diplomas, and the old chess.html#school URL redirects to the standalone school page.

Learn JavaScript includes ten lessons and 67 sequential teaching pages, with 229 practice questions and 65 coding exercise pages. Lesson 1 has 20 pages, beginning with the VS Code download link, installation alternatives, project folders and files, then HTML, CSS and JavaScript. Lessons 2 and 3 each have six pages, and lessons 4–10 each have five.

Each page has explanations, a worked example where appropriate, practice instructions, a starter and isolated code checks where appropriate. All practice questions and all code checks must pass to unlock the next page. After every page in a lesson is complete, a separate 20-question exam becomes available. A passing letter grade (80% or higher) unlocks the next lesson. Failed exams can be retried. The scientific calculator project requires all ten lesson exams to pass first, then all 29 randomized/boundary checks across 16 operations. The separate graduation examination has 50 questions, covering all ten lessons; passing at 80% or higher earns the diploma. The exam question and option order are shuffled. A verified account is required for saved grades and a diploma. Guests can study and take unsaved practice exams.

The course's expanded version preserves already-awarded diplomas, but older unfinished four-question quiz progress does not satisfy the new requirements. Drafts are stored per account and teaching page.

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

Calculator tests exercise the student's UI via button clicks, and the Worker recomputes the expected numeric results. The final exam and diploma are verified and saved by the Worker. Since the code is intentionally executed in the browser, a determined user could fabricate practice check or calculator test output; the diploma is a site learning achievement, not a tamper-proof credential. Student source is never executed by the Worker.

The collectible is stored at users/{uid}/diplomas/javascript and the awarded grade is shown on the diploma. Passing progress and diploma writes are atomic.
