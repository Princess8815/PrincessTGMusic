// Public production origins use live checkout; local and branch previews use sandbox.
const LIVE_ORIGINS = new Set([
  "https://princesstg-creations.com",
  "https://princesstgcreations.pages.dev"
]);
export const STORE_WORKER_URL = LIVE_ORIGINS.has(globalThis.location?.origin)
  ? "https://princesstg-cd-store-live.transgirl1991.workers.dev"
  : "https://princesstg-cd-store.transgirl1991.workers.dev";
