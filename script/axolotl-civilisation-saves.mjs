export const SAVE_KEY = "ptg:axolotl-civilisation:resources:v1";
export const cloudSavePath = uid => ["users", uid, "civilisationSaves", "village"];

export class SaveConflict extends Error {}
export function firestoreVillageStore(sdk, db) {
  const ref = uid => sdk.doc(db, ...cloudSavePath(uid));
  return {
    async load(uid) {
      const snapshot = await sdk.getDocFromServer(ref(uid));
      return snapshot.exists() ? snapshot.data() : null;
    },
    save(uid, state, expectedRevision) {
      const document = ref(uid);
      return sdk.runTransaction(db, async tx => {
        const snapshot = await tx.get(document);
        const revision = snapshot.exists() ? snapshot.data().revision : 0;
        if (revision !== expectedRevision) throw new SaveConflict("The cloud village is newer.");
        tx.set(document, {revision: revision + 1, updatedAt: sdk.serverTimestamp(), state});
        return revision + 1;
      });
    },
  };
}

const safeRevision = value => Number.isSafeInteger(value) && value >= 0;
const validRemote = data => data != null && safeRevision(data.revision) && data.revision > 0
  && [3,4,5].includes(data.state?.economyVersion) && typeof data.state === "object";

function withLoadDeadline(promise, ms = 4500) {
  let timer;
  const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(Error("Load timed out")), ms); });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

export function createVillageSaves({storage, apply, snapshot, notify, readDeadline = withLoadDeadline}) {
  const guest = {key:SAVE_KEY, uid:null, busy:false};
  let slot = guest;
  const read = key => {
    try { return JSON.parse(storage().getItem(key)); } catch { return null; }
  };
  const write = (key, value) => {
    try { storage().setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  };
  const signal = (message, account = slot) => {
    if (account === slot) notify({message, saving:!!slot.busy, loading:!!slot.loading, conflict:!!slot.conflict});
  };
  function cache(state, played = false) {
    if (!slot.uid) return write(SAVE_KEY, state);
    if (played) { slot.dirty = true; slot.playCount++; }
    return write(slot.key, {state, revision:slot.revision, dirty:slot.dirty});
  }
  function adopt(account, remote) {
    account.revision = remote?.revision ?? 0;
    account.conflict = false;
    account.dirty = false;
    apply(remote?.state ?? null);
    cache(snapshot());
  }
  async function select({uid, scope, store} = {}) {
    if (!uid) {
      if (slot !== guest) { slot = guest; apply(read(SAVE_KEY)); }
      signal("Sign in to save across devices.");
      return;
    }
    const key = SAVE_KEY + ":" + scope + ":" + encodeURIComponent(uid);
    if (slot.key === key) return;
    const local = read(key);
    const account = {uid, key, store, revision:safeRevision(local?.revision) ? local.revision : null,
      dirty:!!local?.dirty, playCount:0, loading:true};
    slot = account;
    apply(local?.state ?? null);
    signal("Checking your cloud save…");
    try {
      const remote = await readDeadline(store.load(uid));
      if (slot !== account) return;
      if (remote && !validRemote(remote)) throw Error("Unsupported save format");
      if (remote) {
        if (local?.state && account.dirty && account.revision !== remote.revision) {
          account.conflict = true;
          return;
        }
        if (!local?.state || !account.dirty) adopt(account, remote);
      } else {
        // Start from the existing device village only if the account has no cloud save.
        if (!local?.state) apply(read(SAVE_KEY));
        account.revision = 0;
        cache(snapshot());
      }
    } catch {
      signal("Cloud unavailable. Your device save stays here.", account);
      account.unavailable = true;
    } finally {
      account.loading = false;
      signal(account.conflict ? "Another device saved newer progress. Your local copy is safe."
        : account.unavailable ? "Cloud unavailable. Your device save stays here."
        : account.revision ? "Cloud save ready." : "Use Save Game to save to your account.", account);
    }
  }
  async function saveNow() {
    const account = slot;
    if (account.loading || account.busy || account.conflict) return;
    const state = snapshot(), localOk = cache(state);
    if (!account.uid) {
      signal(localOk ? "Saved on this device. Sign in for cloud saves." : "This browser blocked the device save.");
      return;
    }
    const playCount = account.playCount;
    account.busy = true;
    account.unavailable = false;
    signal("Saving to your account…");
    let message;
    try {
      if (account.revision === null) {
        const remote = await readDeadline(account.store.load(account.uid));
        if (slot !== account) return;
        if (remote) {
          if (!validRemote(remote)) throw Error("Unsupported save format");
          throw new SaveConflict();
        }
        account.revision = 0;
      }
      const revision = await account.store.save(account.uid, state, account.revision);
      if (slot !== account) return;
      account.revision = revision;
      account.dirty = account.playCount !== playCount;
      cache(snapshot());
      message = account.dirty ? "Saved. Newer moves are still on this device." : "Saved to your account.";
    } catch (error) {
      account.conflict = error instanceof SaveConflict;
      message = account.conflict ? "Another device saved newer progress. Your local copy is safe."
        : localOk ? "Cloud save failed. Saved on this device instead." : "Save failed. Keep this page open and retry.";
    } finally {
      account.busy = false;
      if (message) signal(message, account);
    }
  }
  async function loadCloud() {
    const account = slot;
    if (!account.uid || !account.conflict || account.busy) return;
    account.busy = true;
    signal("Loading the cloud village…");
    let message;
    try {
      const remote = await readDeadline(account.store.load(account.uid));
      if (slot !== account) return;
      if (!validRemote(remote)) throw Error("Cloud village is unavailable");
      if (!write(account.key + ":previous", {state:snapshot(), revision:account.revision, dirty:account.dirty})) {
        throw Error("Local backup unavailable");
      }
      adopt(account, remote);
      message = "Cloud village loaded. Your previous village was backed up on this device.";
    } catch {
      message = "Could not load the cloud village safely. Your village was not replaced.";
    } finally {
      account.busy = false;
      if (message) signal(message, account);
    }
  }
  return {cache, select, saveNow, loadCloud, isLoading:() => !!slot.loading};
}
