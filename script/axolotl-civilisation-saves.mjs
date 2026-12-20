import {serverFor} from "./axolotl-civilisation-shop-core.mjs?v=classic-parity-1";
export const SAVE_KEY = "ptg:axolotl-civilisation:resources:v1";
export const cloudSavePath = (uid,server = "solo") => {
  const slot = serverFor(server);
  if (!slot) throw Error("Unknown server");
  return ["users",uid,"civilisationSaves",slot.saveId];
};
export const localSaveKey = (server = "solo") => {
  if (!serverFor(server)) throw Error("Unknown server");
  return server === "solo" ? SAVE_KEY : SAVE_KEY + ":" + server;
};

export class SaveConflict extends Error {}

// Expedition history stays on this device until the cloud schema supports it.
function cloudVillageState(state){
  if(state.expeditions?.march?.kind==="resource")throw Error("The gathering team is still away.");
  if(!state.expeditions?.lastResource)return state;
  const {lastResource,...expeditions}=state.expeditions;
  return {...state,expeditions};
}
export function firestoreVillageStore(sdk, db, server = "solo") {
  const ref = uid => sdk.doc(db, ...cloudSavePath(uid,server));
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
        tx.set(document, {revision: revision + 1, updatedAt: sdk.serverTimestamp(), state:cloudVillageState(state)});
        return revision + 1;
      });
    },
  };
}

const safeRevision = value => Number.isSafeInteger(value) && value >= 0;
const validRemote = data => data != null && safeRevision(data.revision) && data.revision > 0
  && [3,4,5,6,7,8,9,10,11,12,13,14,15,16,17].includes(data.state?.economyVersion) && typeof data.state === "object";

function withLoadDeadline(promise, ms = 4500) {
  let timer;
  const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(Error("Load timed out")), ms); });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

export function createVillageSaves({storage, apply, snapshot, notify, readDeadline = withLoadDeadline, server = "solo"}) {
  const saveKey = localSaveKey(server);
  const guest = {key:saveKey, uid:null, busy:false};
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
    if(slot.localRun)return write(slot.key+":fresh-solo",state);
    if (!slot.uid) return write(saveKey, state);
    if (played) { slot.dirty = true; slot.playCount++; }
    return write(slot.key, {state, revision:slot.revision, dirty:slot.dirty});
  }
  function adopt(account, remote, gathering=null) {
    account.revision = remote?.revision ?? 0;
    account.conflict = false;
    account.dirty = false;
    const state=remote?.state;
    apply(state&&gathering?.completedAt&&!state.expeditions?.lastResource?
      {...state,expeditions:{...state.expeditions,lastResource:gathering}}:state??null);
    cache(snapshot());
  }
  async function select({uid, scope, store} = {}) {
    if (!uid) {
      if (slot !== guest) { slot = guest; apply(guest.localRun ? read(saveKey+":fresh-solo") : read(saveKey)); }
      signal("Sign in to save across devices.");
      return;
    }
    const key = saveKey + ":" + scope + ":" + encodeURIComponent(uid);
    if (slot.key === key) return;
    const local = read(key);
    const fresh=server==="solo"?read(key+":fresh-solo"):null;
    const account = {uid, key, store, revision:safeRevision(local?.revision) ? local.revision : null,
      dirty:!!local?.dirty, playCount:0, loading:true};
    slot = account;
    if(fresh){
      account.localRun=true;account.loading=false;
      apply(fresh);signal("Fresh Solo city on this device. Your cloud city is unchanged.");return;
    }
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
        if (!local?.state || !account.dirty) adopt(account,remote,local?.revision===remote.revision?local?.state?.expeditions?.lastResource:null);
      } else {
        // Start from the existing device village only if the account has no cloud save.
        if (!local?.state) apply(read(saveKey));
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
    if (account.localRun) {
      signal(localOk?"Fresh Solo city saved on this device.":"This browser blocked the device save.");
      return;
    }
    if (!account.uid) {
      signal(localOk ? "Saved on this device. Sign in for cloud saves." : "This browser blocked the device save.");
      return;
    }
    if(state.expeditions?.march?.kind==="resource"){
      signal(localOk?"Saved on this device. Cloud save is available after your gathering team returns.":"This browser blocked the device save.");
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
      return {uid:account.uid, prestige:state.prestige, townHall:state.buildings?.townHall};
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
  async function shopPurchase(run) {
    const account = slot;
    if (account.localRun) throw Error("Your fresh device-only city cannot spend shared Star Coins.");
    if (!account.uid || account.busy || account.loading || account.conflict) throw Error("Load your account village before shopping.");
    account.busy = true;
    account.shopBusy=true;
    signal("Saving progress before purchase.");
    try {
      let revision = account.revision;
      if (revision === null) throw Error("Cloud village unavailable. Reconnect before shopping.");
      const state = snapshot();
      if(state.expeditions?.march?.kind==="resource")throw Error("Wait for your gathering team to return before using the shop.");
      revision = await account.store.save(account.uid,state,revision);
      if (slot !== account) throw Error("Account changed before purchase.");
      account.revision=revision;
      account.dirty=false;
      cache(state);
      const purchased = await run(revision,account.uid);
      if (slot !== account) return null;
      if (!validRemote(purchased?.village) || purchased.village.revision <= revision) throw Error("Purchase not confirmed. Reopen the shop to check.");
      adopt(account,purchased.village,state.expeditions?.lastResource);
      return purchased;
    } catch(error) {
      if (error instanceof SaveConflict) account.conflict=true;
      // A timed-out request can still commit. Reconcile the authoritative revision
      // before another action; do not auto-retry a charged purchase with a new ID.
      if (slot === account && !account.conflict) {
        try {
          const found = await readDeadline(account.store.load(account.uid));
          if (slot === account && validRemote(found) && found.revision > (account.revision??0)) adopt(account,found);
        } catch { /* Revision check on the next save also protects the cloud copy. */ }
      }
      throw error;
    } finally {
      account.busy=false;
      account.shopBusy=false;
      signal(account.conflict ? "Another device saved newer progress. Your local copy is safe." : "Cloud save ready.",account);
    }
  }
  if(server==="solo"&&read(saveKey+":fresh-solo")){
    guest.localRun=true;
  }
  function startFreshSolo(){
    const account=slot;
    if(server!=="solo"||account.loading||account.busy)return false;
    const before=snapshot();
    if(!write(account.key+":solo-backup",{state:before,revision:account.revision??null,dirty:!!account.dirty})){
      signal("Reset stopped because the old city could not be backed up.");return false;
    }
    const wasLocal=account.localRun;
    account.localRun=true;
    apply(null);
    if(!write(account.key+":fresh-solo",snapshot())){
      account.localRun=wasLocal;
      apply(before);signal("Reset stopped because the fresh city could not be saved.");return false;
    }
    account.localRun=true;
    signal("Fresh Solo city started on this device. Your old city is backed up.");
    return true;
  }
  function restorePreviousSolo(){
    const account=slot, prior=read(account.key+":solo-backup");
    if(!account.localRun||account.busy||!prior?.state)return false;
    try{storage().removeItem(account.key+":fresh-solo");}catch{return false;}
    account.localRun=false;
    account.revision=prior.revision;
    account.dirty=prior.dirty;
    apply(prior.state);
    cache(snapshot());
    signal("Restored your previous Solo city.");
    return true;
  }
  return {cache, select, saveNow, loadCloud, shopPurchase, startFreshSolo,restorePreviousSolo,isFreshSolo:()=>!!slot.localRun, deviceKey:()=>slot.key+(slot.localRun?":fresh-solo":""), isLoading:() => !!slot.loading,
    isShopBusy:() => !!slot.shopBusy};
}
