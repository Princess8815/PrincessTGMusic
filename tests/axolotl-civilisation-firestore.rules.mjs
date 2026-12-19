import {readFileSync} from "node:fs";
import {test,after,before} from "node:test";
import assert from "node:assert/strict";
import {initializeTestEnvironment,assertSucceeds,assertFails} from "@firebase/rules-unit-testing";
import * as sdk from "firebase/firestore";
import {restoreCivilisation} from "../script/axolotl-civilisation.mjs";
import {cloudSavePath,firestoreVillageStore,SaveConflict} from "../script/axolotl-civilisation-saves.mjs";
let env;
const uid="village-owner";
const auth=(id,provider="password")=>env.authenticatedContext(id,{firebase:{sign_in_provider:provider}}).firestore();
const state=restoreCivilisation({wood:25},1000);
before(async()=>{env=await initializeTestEnvironment({projectId:"demo-civilisation-saves",firestore:{rules:readFileSync("security/firestore.rules","utf8")}});});
after(async()=>{await env?.cleanup();});
test("a village can be saved and restored across clients; only its owner and exact slot can access it",async()=>{
  const owner=auth(uid), second=auth(uid), other=auth("different-player"),
    anonymous=auth(uid,"anonymous"), signedOut=env.unauthenticatedContext().firestore();
  const store=firestoreVillageStore(sdk,owner), remote=firestoreVillageStore(sdk,second);
  assert.equal(await assertSucceeds(store.load(uid)),null);
  assert.equal(await assertSucceeds(store.save(uid,state,0)),1);
  assert.deepEqual((await assertSucceeds(remote.load(uid))).state,state);
  const next=structuredClone(state);next.resources.gold=2.3;
  assert.equal(await assertSucceeds(remote.save(uid,next,1)),2);
  await assert.rejects(store.save(uid,state,1),SaveConflict);
  for (const db of [other,anonymous,signedOut]) {
    const target=sdk.doc(db,...cloudSavePath(uid));
    await assertFails(sdk.getDocFromServer(target));
    await assertFails(sdk.setDoc(target,{state,revision:3,updatedAt:sdk.serverTimestamp()}));
  }
  const target=sdk.doc(owner,...cloudSavePath(uid));
  await assertFails(sdk.getDocs(sdk.collection(owner,"users",uid,"civilisationSaves")));
  await assertFails(sdk.deleteDoc(target));
  await assertFails(sdk.setDoc(sdk.doc(owner,"users",uid,"civilisationSaves","other"),{state,revision:1,updatedAt:sdk.serverTimestamp()}));
  const invalid=structuredClone(state);invalid.resources.wood=101;
  await assertFails(sdk.setDoc(target,{state:invalid,revision:3,updatedAt:sdk.serverTimestamp()}));
  await assertFails(sdk.setDoc(target,{state,revision:3,updatedAt:sdk.serverTimestamp(),extra:true}));
  await assertFails(sdk.setDoc(target,{state,revision:4,updatedAt:sdk.serverTimestamp()}));
  assert.equal((await remote.load(uid)).state.resources.gold,2.3);
});

test("legacy villages can upgrade and older clients cannot erase research", async()=>{
  const user="research-owner", store=firestoreVillageStore(sdk,auth(user));
  const next=restoreCivilisation({wood:25,techLevels:{agriculture:1},techPoints:45,buildings:{school:1},research:{id:"forestry",finishesAt:4000}},1000);
  const legacy=structuredClone(state);
  legacy.economyVersion=3;
  delete legacy.techLevels;delete legacy.techPoints;delete legacy.research;delete legacy.acquiredLand;
  delete legacy.buildings.school;delete legacy.buildings.researchFacility;delete legacy.workers.researchFacility;
  assert.equal(await assertSucceeds(store.save(user,legacy,0)),1);
  assert.equal(await assertSucceeds(store.save(user,next,1)),2);
  await assertFails(store.save(user,legacy,2));
  const tooHigh=structuredClone(next);tooHigh.techLevels.agriculture=11;
  await assertFails(store.save(user,tooHigh,2));
  assert.deepEqual((await store.load(user)).state,next);
});
