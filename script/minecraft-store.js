import {auth, usingLocalFirebaseEmulators} from "./firebase.js";

const endpoint = "https://princesstg-cd-store-live.transgirl1991.workers.dev/minecraft/";

export async function minecraft(action, user, data = {}) {
  if (usingLocalFirebaseEmulators) throw Error("Minecraft purchases are disabled in local preview.");
  const idToken = user ? await user.getIdToken(true) : undefined;
  if (user && auth.currentUser?.uid !== user.uid) throw Error("Your signed-in account changed.");
  const response = await fetch(endpoint + (action === "status" ? "account-link" : "store"), {
    method: "POST", cache: "no-store", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({...data, action, idToken}), signal: AbortSignal.timeout(25000)
  });
  const value = await response.json().catch(() => null);
  if (!response.ok || !value) {
    throw Object.assign(Error(value?.error || "Minecraft store unavailable. Please try again."), {
      status: value?.error ? response.status : 0
    });
  }
  return value;
}

export function matching(rows, query) {
  const terms = query.toLowerCase().split(/[\s_]+/).filter(Boolean);
  return !terms.length ? rows : rows.filter(({key, name}) => {
    const text = (name + " " + key).toLowerCase();
    return terms.every(term => text.includes(term));
  });
}

export const coins = price => price.toLocaleString() + (price === 1 ? " Star Coin" : " Star Coins");
export const byName = (a,b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key);
export const stale = syncedAt => !(syncedAt > Date.now() - 86400000);
export const el = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
