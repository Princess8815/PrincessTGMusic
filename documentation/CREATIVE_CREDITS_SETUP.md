# PrincessTG memberships and Creative Credits

This branch is not a production deployment. Public OpenAI generation is **off**
and the two public spending caps default to zero. The existing staff image
editor remains independent. No ElevenLabs access or charge splitting is
required for this release.

## Paid terms and credits

- Bubbles is free, and Flowey, Aqualily and Marina are prepaid at $10, $30 and
  $99 per 30 days. Their 365-day options cost ten monthly payments ($100, $300 and $990 respectively), a two-month saving. Annual credits still arrive in twelve windows. These are
  one-time Stripe payments, not auto-renewing subscriptions.
- Users with existing paid time receive Flowey during that time. New terms
  queue behind already-purchased time, including changes to a higher or lower
  tier. A refund/dispute removes the attributable unspent term, shifts later
  paid terms forward, and flags the order for review; previously spent credits
  do not return. Legacy purchases without a tracked grant require review.
- Credits do not roll over or carry a cash value. Legacy users receive 2,000
  Creative Credits each UTC calendar month while active. New schedules receive
  an allowance at the start of each paid credit window, and the twelfth
  annual allowance is usable through day 365. The three paid budgets are
  2,000, 10,000 and 50,000 credits per window.
- 1,000 is approximately $1 of PrincessTG allowance **before** the 15%
  operating margin. Do not describe credits as exactly $1 of OpenAI spend.

## Operator release checklist

1. Review the branch and run `node run-tests.mjs unit`. No provider key is
   needed. Test the new Firestore rules in a non-production Firebase project
   and confirm that membership descriptions are public while owner-only edits
   and private player state remain protected.
2. Use Stripe **test mode** to work through an existing Flowey member, each
   monthly/annual option, a duplicate payment notification, a refund, and an
   account switch. Enable the six new SKUs on the sandbox Worker by setting
   `MEMBERSHIP_TIER_CHECKOUT=yes` and its verified Stripe
   `MEMBERSHIP_TIER_TAX_CODE`. Production has separate configuration,
   webhooks, and data. Do not transfer sandbox memberships or wallet balances.
   Existing legacy SKUs remain available until the new catalog is explicitly
   configured. The live package editor can override display copy or disable
   a tier SKU, not change its canonical price or duration.
   The Upgrade Membership page uses the Stripe Payment Element with Checkout
   Sessions, not the merchandise shipping form. The Worker must have its
   existing matching-mode Stripe publishable key as well as its secret key.
   Automatic tax stays enabled; Stripe collects the minimum billing location
   it needs (such as country or postal code). Test the exact amount shown on
   the page and complete the payment in place. Guest sign-in and unfinished
   checkouts must not create duplicate charges. The older hosted checkout
   stays available for outstanding order references and legacy storefronts.
3. Verify the OpenAI project can access the two configured models with the
   existing server-side `OPENAI_API_KEY` secret. Do not put the key in chat,
   Git, JavaScript, or Firebase. Set a project spend alert/limit separately
   from the Worker limits. No Cloudflare Worker secret needs to go in the
   static website or mobile app.
4. Recheck current standard prices in [OpenAI's pricing guide](https://developers.openai.com/api/docs/pricing)
   and [image calculator](https://developers.openai.com/api/docs/guides/image-generation#calculating-costs).
   For this branch, GPT-5.4 mini is $0.75 input, $0.075 cached input and $4.50
   output per million tokens. GPT-Image-2.6 Flare is $5 text input, $8 image
   input and $30 output per million tokens. At 1536×1024 the official
   calculator estimates 664/1,132/1,372 output tokens for low/medium/high.
   The reserved ceilings are 800/1,300/1,600 plus a bounded text input
   estimate. Generation requests use only those fixed models, standard pricing
   and documented quality parameters.
5. In a separate staging Worker and database, set positive
   `CREATIVE_GLOBAL_DAILY_CREDITS` and `CREATIVE_GLOBAL_MONTHLY_CREDITS`.
   The first caps a rolling 24 hours, the second a UTC calendar month. The
   Add the exact staging frontend origin to the staging Worker's allowlist. The
   ledger atomically reserves both limits and the member's allowance before
   sending a provider request. Test actual usage against the estimate across
   all image qualities plus a long text request. Confirm charge reconciliation,
   the two caps and the duplicate submission path before enabling public AI.
6. Confirm the sign-up and generation disclosures, desktop/mobile behavior,
   and checkout return with a dedicated staging account. Production launch,
   deployment, public enabling, and any provider cost are separate decisions.

## Troubleshooting and privacy

The user sees a quote before paid generation. The ledger stores the operation,
request ID, estimated/settled credit units and timing, not prompts, text, or
images. The same request ID cannot be used again to spend, including after a
timeout. A definitive non-billable rejection releases the hold. An ambiguous
provider response keeps the hold marked for review; use provider usage records
to resolve it, never automatically reissue it. If reported cost exceeds the
estimate, the member is not debited more than their held amount; the platform's
global cap still counts the known provider charge.

Requests go to OpenAI for processing. Responses use `store:false` where
supported. Project content stays in the signed-in account's local browser
storage unless the user explicitly exports a file. This is not a promise
that the provider never retains processing or abuse-monitoring data.
