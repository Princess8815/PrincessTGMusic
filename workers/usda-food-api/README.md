# USDA food lookup deployment

From this directory run `npx wrangler deploy` using the Cloudflare account that owns usda-food-api. The existing USDA_API_KEY secret should be preserved; never commit it. Confirm the FOOD_RATE_LIMIT binding exists (15 requests per minute per IP and per UID, per Cloudflare location). Cache hits also require a valid live Firebase login. The limiter is not a global quota guarantee.

Test using a signed-in live Firebase account in a local preview or the site. Firebase emulator tokens cannot authenticate against the production Worker; the bundled offline lookup remains available in emulator mode. The public guest lookup is unchanged. No Firestore schema changes. Search results show USDA nutrition per 100 g; unknown nutrients are not zero. Portion estimates are transferred into the existing editable entry fields. Other nutrients are displayed, not stored.

Before merging, verify CORS for the actual preview hostname (localhost and 127.0.0.1 are allowed), rejected unauthenticated requests, rate limits, food results, serving conversion, and saving a diary and plan entry. No actual health journal records are transmitted to USDA, only the search term. Avoid entering private information in food queries.
