import {test} from "node:test";
import assert from "node:assert/strict";
import {createVillageSaves, firestoreVillageStore, SAVE_KEY, SaveConflict} from "../script/axolotl-civilisation-saves.mjs";
import {restoreCivilisation} from "../script/axolotl-civilisation.mjs";
const fresh = wood=>restoreCivilisation({wood}, 1000);
const scope = "test-project";
const accountKey = uid=>SAVE_KEY+":"+scope+":"+uid;
function device(storage = new Map()) {
  let state = storage.get(SAVE_KEY) ? JSON.parse(storage.get(SAVE_KEY)) : fresh(0), status;
  const saves = createVillageSaves({
    storage:()=>({getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}),
    apply:raw=>{state=restoreCivilisation(raw,1000);},
    snapshot:()=>structuredClone(state), notify:value=>{status=value;},
  });
  return {storage,saves,get state(){return state;},get status(){return status;}};
}
function backend() {
  const records = new Map();
  return {records,load:async uid=>records.get(uid)??null,async save(uid,state,base) {
    if (base !== (records.get(uid)?.revision??0)) throw new SaveConflict();
    records.set(uid,{revision:base+1,state});
    return base+1;
  }};
}

test("guest Save Game survives reload and signing into an empty account imports only when saved", async()=>{
  const first=device();
  first.state.resources.wood=27;
  await first.saves.saveNow();
  assert.match(first.status.message,/Saved on this device/);
  const same=device(first.storage), other=device(), store=backend();
  assert.equal(same.state.resources.wood,27);
  await same.saves.select({uid:"alice",scope,store});
  assert.equal(same.state.resources.wood,27);
  assert.equal(store.records.size,0);
  await same.saves.saveNow();
  assert.equal(store.records.get("alice").state.resources.wood,27);
  await other.saves.select({uid:"alice",scope,store});
  assert.equal(other.state.resources.wood,27);
  await other.saves.select({uid:"bob",scope,store});
  assert.equal(other.state.resources.wood,0);
});

test("concurrent updates cannot stomp the cloud; explicit restore preserves the local copy",async()=>{
  const a=device(), b=device(), store=backend(), account={uid:"alice",scope,store};
  await a.saves.select(account);
  await a.saves.saveNow();
  await b.saves.select(account);
  a.state.resources.wood=30;
  a.saves.cache(a.state,true);
  await a.saves.saveNow();
  b.state.resources.wood=14;
  b.saves.cache(b.state,true);
  await b.saves.saveNow();
  assert.equal(b.status.conflict,true);
  assert.equal(store.records.get("alice").state.resources.wood,30);
  assert.equal(JSON.parse(b.storage.get(accountKey("alice"))).state.resources.wood,14);
  const reload=device(b.storage);
  await reload.saves.select(account);
  assert.equal(reload.status.conflict,true);
  await reload.saves.loadCloud();
  assert.equal(reload.state.resources.wood,30);
  assert.equal(JSON.parse(reload.storage.get(accountKey("alice")+":previous")).state.resources.wood,14);
});

test("offline edits remain on their account and never replace an unknown cloud save",async()=>{
  const d=device(), store=backend(), account={uid:"alice",scope,store};
  const original=store.load;
  store.load=async()=>{throw Error("Offline");};
  await d.saves.select(account);
  d.state.resources.wood=23;
  d.saves.cache(d.state,true);
  await d.saves.saveNow();
  assert.match(d.status.message,/Saved on this device/);
  store.load=original;
  store.records.set("alice",{revision:2,state:fresh(17)});
  await d.saves.saveNow();
  assert.equal(d.status.conflict,true);
  assert.equal(store.records.get("alice").state.resources.wood,17);
  await d.saves.select();
  assert.equal(d.state.resources.wood,0);
});

test("a stale account load cannot replace the newly selected account's village",async()=>{
  const d=device(), store=backend();
  let resolve;
  const waiting=new Promise(r=>{resolve=r;});
  const old=d.saves.select({uid:"alice",scope,store:{load:()=>waiting}});
  store.records.set("bob",{revision:1,state:fresh(46)});
  await d.saves.select({uid:"bob",scope,store});
  resolve({revision:1,state:fresh(80)});
  await old;
  assert.equal(d.state.resources.wood,46);
});

test("a capital gathering march stays on-device until the troops and cargo come home",async()=>{
  const d=device(), store=backend(), account={uid:"alice",scope,store};
  await d.saves.select(account);
  d.state.expeditions.march={kind:"resource"};
  await d.saves.saveNow();
  assert.match(d.status.message,/after your gathering team returns/);
  assert.equal(store.records.size,0);
  let purchase=false;
  await assert.rejects(d.saves.shopPurchase(()=>{purchase=true;}),/gathering team/);
  assert.equal(purchase,false);
  d.state.expeditions.march=null;
  await d.saves.saveNow();
  assert.equal(store.records.get("alice").revision,1);
});
test("the versioned Firestore payload keeps combat reports and omits device-only gathering history",async()=>{
  let written;
  const sdk={doc:(_,...parts)=>parts,serverTimestamp:()=>0,runTransaction:(_,fn)=>fn({
    get:async()=>({exists:()=>false}),set:(_doc,data)=>{written=data;},
  })};
  const store=firestoreVillageStore(sdk,{});
  const state={expeditions:{march:null,lastBattle:{at:5},lastResource:{completedAt:7}}};
  await store.save("uid",state,0);
  assert.deepEqual(written.state.expeditions,{march:null,lastBattle:{at:5}});
  assert.deepEqual(state.expeditions.lastResource,{completedAt:7});
});
