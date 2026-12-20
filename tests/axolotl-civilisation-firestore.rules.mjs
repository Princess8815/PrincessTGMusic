import {readFileSync} from "node:fs";
import {test,after,before} from "node:test";
import assert from "node:assert/strict";
import {initializeTestEnvironment,assertSucceeds,assertFails} from "@firebase/rules-unit-testing";
import * as sdk from "firebase/firestore";
import {restoreCivilisation,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
const savedVillage = (data,time) => serializeCivilisation(restoreCivilisation(data,time));
import {cloudSavePath,firestoreVillageStore,SaveConflict} from "../script/axolotl-civilisation-saves.mjs";
let env;
const checkpoint = (name,promise) => promise.catch(err=>{throw new Error(name + ": " + err.message,{cause:err});});
const uid="village-owner";
const auth=(id,provider="password")=>env.authenticatedContext(id,{firebase:{sign_in_provider:provider}}).firestore();
const state=savedVillage({wood:25},1000);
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
  const next=savedVillage({wood:25,techLevels:{agriculture:1},techPoints:45,buildings:{school:1},research:{id:"forestry",finishesAt:4000}},1000);
  const legacy=structuredClone(state);
  legacy.economyVersion=3;
  delete legacy.buildings.house;
  delete legacy.techLevels;delete legacy.techPoints;delete legacy.research;delete legacy.acquiredLand;
  delete legacy.buildings.school;delete legacy.buildings.researchFacility;delete legacy.workers.researchFacility;
  assert.equal(await assertSucceeds(store.save(user,legacy,0)),1);
  assert.equal(await checkpoint("v3 to v5 with forestry pending",store.save(user,next,1)),2);
  await assertFails(store.save(user,legacy,2));
  const tooHigh=structuredClone(next);tooHigh.techLevels.agriculture=11;
  await assertFails(store.save(user,tooHigh,2));
  assert.deepEqual((await store.load(user)).state,next);
});

test("v4 stays writable and can upgrade to gated House research and housing", async()=>{
  const user="housing-owner", store=firestoreVillageStore(sdk,auth(user));
  const techLevels={agriculture:1,forestry:1,stoneworking:1,metallurgy:1};
  const v4=savedVillage({techLevels},1000);
  v4.economyVersion=4;delete v4.buildings.house;delete v4.techLevels.house;
  assert.equal(await assertSucceeds(store.save(user,v4,0)),1);
  assert.equal(await checkpoint("existing v4 update",store.save(user,v4,1)),2);
  const now=savedVillage({techLevels,construction:{id:"school",finishesAt:3000},research:{id:"house",finishesAt:61000}},1000);
  const locked=structuredClone(now);locked.techLevels.metallurgy=0;
  await assertFails(store.save(user,locked,2));
  assert.equal(await checkpoint("upgrade with House research pending",store.save(user,now,2)),3);
  const built=savedVillage({techLevels:{...techLevels,house:1},buildings:{house:1},population:5,construction:{id:"house",finishesAt:3000},research:{id:"forestry",finishesAt:31000}},1000);
  assert.equal(await checkpoint("save completed House",store.save(user,built,3)),4);
  const bad=structuredClone(built);bad.techLevels.house=2;
  await assertFails(store.save(user,bad,4));
  await assertFails(store.save(user,v4,4));
  assert.deepEqual((await store.load(user)).state,built);
});

test("v6 validates troop training and preserves owner-only save upgrades", async()=>{
  const user="barracks-owner", store=firestoreVillageStore(sdk,auth(user));
  const v5=savedVillage({techLevels:{agriculture:1},buildings:{school:1},huts:30,population:29,taxRate:10},1000);
  const v6=restoreCivilisation({...v5,economyVersion:6},1000);
  assert.equal(v6.populationTrend,-1);
  for(const id of ['construction','stockpile','musterGrounds','garrisonNetwork','militaryScience','militaryTradition','ironWorking','archery',
    'horsebackRiding','compass','medicine','machinery','engineering','metalCasting','informatics','privateering','logistics']) v6.techLevels[id]=0;
  v6.techLevels.musterGrounds=1;
  v6.techLevels.garrisonNetwork=10;
  v6.populationTrend=-1;
  v6.troops=Object.fromEntries(['worker','warrior','scout','pikeman','swordsman','archer','cavalry','cataphract',
    'transporter','ballista','batteringRam','catapult'].map(id=>[id,0]));
  v6.troops.worker=1;
  v6.training=Object.fromEntries(Array.from({length:10},(_,i)=>[String(i+1),{id:"worker",count:2,finishesAt:101000}]));
  v6.research={id:"militaryScience",finishesAt:31000};
  assert.equal(await assertSucceeds(store.save(user,v5,0)),1);
  assert.equal(await checkpoint("v5 to v6 with a full training roster",store.save(user,v6,1)),2);
  assert.deepEqual((await store.load(user)).state,v6);
  const malformed=[
    s=>delete s.troops.worker,
    s=>{s.troops.worker=1000001},
    s=>{s.troops.dragon=1},
    s=>{s.training["11"]=s.training["1"]},
    s=>{s.techLevels.garrisonNetwork=9},
    s=>{s.research.id="archery"},
    s=>{s.buildings.school=0},
    s=>{s.techLevels.musterGrounds=0},
    s=>{s.training["1"].id="dragon"},
    s=>{s.training["1"].count=0},
    s=>{s.training["1"].count=6001},
    s=>{s.training["1"].finishesAt=1.4},
    s=>{s.training["1"].extra=true},
    s=>{s.populationTrend=2},
    s=>{s.armyUpkeepCarry=-1},
    s=>{s.armyUpkeepCarry=36},
    s=>{s.armyUpkeepCarry=1.5},
    s=>{s.techLevels.garrisonNetwork=11},
    s=>delete s.techLevels.archery,
    s=>{s.research.id="dragon"},
  ];
  for(const mutate of malformed){
    const invalid=structuredClone(v6);mutate(invalid);
    await assertFails(store.save(user,invalid,2));
  }
  await assertFails(store.save(user,v5,2));
  await assertFails(sdk.getDocFromServer(sdk.doc(auth("other-barracks-owner"),...cloudSavePath(user))));
  const next=structuredClone(v6);delete next.training["1"];next.troops.worker+=2;
  next.research=null; next.techLevels.militaryScience=1;
  assert.equal(await assertSucceeds(store.save(user,next,2)),3);
  assert.deepEqual((await store.load(user)).state,next);
});

test("storehouses expand the capacity of all five v6 resource counters only", async()=>{
  const user="storehouse-owner", store=firestoreVillageStore(sdk,auth(user));
  const v5=savedVillage({},1000);
  assert.equal(await assertSucceeds(store.save(user,v5,0)),1);
  const legacyBuilding=structuredClone(v5);legacyBuilding.buildings.storehouse=0;
  const legacyJob=structuredClone(v5);legacyJob.construction={id:"storehouse",finishesAt:3000};
  await assertFails(store.save(user,legacyBuilding,1));
  await assertFails(store.save(user,legacyJob,1));
  const v6=restoreCivilisation({...v5,economyVersion:6},1000);
  delete v6.buildings.storehouse;
  v6.construction={id:"storehouse",finishesAt:3000};
  assert.equal(await checkpoint("v6 with no completed storehouse",store.save(user,v6,1)),2);
  const noStorehouse=structuredClone(v6);noStorehouse.resources.food=100.01;
  await assertFails(store.save(user,noStorehouse,2));
  v6.buildings.storehouse=2;
  for(const id of Object.keys(v6.resources)) v6.resources[id]=121;
  assert.equal(await checkpoint("v6 storehouse capacity",store.save(user,v6,2)),3);
  assert.deepEqual((await store.load(user)).state,v6);
  for(const id of Object.keys(v6.resources)){
    const over=structuredClone(v6);over.resources[id]=121.01;
    await assertFails(store.save(user,over,3));
  }
  for(const n of [-1,1.5,1001]){
    const bad=structuredClone(v6);bad.buildings.storehouse=n;
    await assertFails(store.save(user,bad,3));
  }
  v6.buildings.storehouse=1000;v6.resources.wood=1e12;
  assert.equal(await checkpoint("v6 storehouse technical ceiling",store.save(user,v6,3)),4);
  const overTechnical=structuredClone(v6);overTechnical.resources.wood=1e12+1;
  await assertFails(store.save(user,overTechnical,4));
});

test("v6 expeditions validate the ten stage slots, timed jobs and plunder overflow", async()=>{
  const user="expedition-owner", store=firestoreVillageStore(sdk,auth(user));
  const v5=savedVillage({techLevels:{agriculture:1,stoneworking:1}},1000);
  assert.equal(await assertSucceeds(store.save(user,v5,0)),1);
  const invalidLegacy=structuredClone(v5);invalidLegacy.construction={id:"rallyStation",finishesAt:3000};
  await assertFails(store.save(user,invalidLegacy,1));
  const v6=restoreCivilisation({...v5,economyVersion:6},1000);
  v6.buildings.rallyStation=1;
  v6.construction={id:"rallyStation",finishesAt:3000};
  v6.techLevels.fortifications=0;
  v6.research={id:"fortifications",finishesAt:4000};
  const forts={trap:3,abatis:0,archerTower:2,rollingLog:0,trebuchet:0};
  const stages=Object.fromEntries(Array.from({length:10},(_,i)=>[String(i+1),{troops:{warrior:20*(i+1)},wallHp:100,forts,clears:i+1,readyAt:2000}]));
  v6.expeditions={stages,hasPlunder:true,
    march:{level:6,arrivesAt:5000,troops:{worker:2}},
    lastBattle:{level:5,won:true,at:3000,returned:{worker:3},losses:{warrior:1},land:4,loot:{food:20},rounds:3},
    forts,fortJob:{id:"trap",count:1,finishesAt:5000}};
  v6.resources.food=150;
  assert.equal(await checkpoint("all ten stage snapshots and plunder overflow",store.save(user,v6,1)),2);
  assert.deepEqual((await store.load(user)).state,v6);
  const malformed=[
    s=>{s.expeditions.hasPlunder=false},
    s=>{for(const stage of Object.values(s.expeditions.stages))stage.clears=0},
    s=>{s.resources.food=1e12+1},
    s=>{s.expeditions.stages["11"]=s.expeditions.stages["1"]},
    s=>{s.expeditions.stages["1"].wallHp=1000000001},
    s=>{s.expeditions.stages["1"].clears=-1},
    s=>{s.expeditions.stages["10"].troops.dragon=1},
    s=>{s.expeditions.march.arrivesAt=0},
    s=>{s.expeditions.march.level=11},
    s=>{s.expeditions.lastBattle.rounds=101},
    s=>{s.expeditions.lastBattle.loot.food=-1},
    s=>{s.expeditions.forts.trap=55001},
    s=>{s.expeditions.fortJob.id="iceWall"},
    s=>{s.buildings.rallyStation=11},
    s=>{s.techLevels.fortifications=11},
    s=>{s.techLevels.stoneworking=0},
  ];
  for(const mutate of malformed){
    const invalid=structuredClone(v6);mutate(invalid);
    await assertFails(store.save(user,invalid,2));
  }
  assert.deepEqual((await store.load(user)).state,v6);
});

test("modern city saves accept Feasting Hall slots and preserve old Inn-era rosters",async()=>{
  const user="feasting-hall-owner", store=firestoreVillageStore(sdk,auth(user));
  const model=restoreCivilisation({economyVersion:17,resources:{gold:100},buildings:{tavern:1},
    city:{base:{townHall:1,tavern:1},levels:{feastingHall:3}},
    heroes:{reed:{xp:0,role:"idle",baseLevel:1,rollSeed:4294967295,points:{politics:0,attack:0,intelligence:0}},lotus:{xp:100,role:"idle"},ink:{xp:25,role:"idle"}}},1000);
  const city=serializeCivilisation(model);
  assert.equal(city.heroes.reed.rollSeed,4294967295);
  assert.equal(await assertSucceeds(store.save(user,city,0)),1);
  const invalidRoll=structuredClone(city);
  invalidRoll.heroes.reed.rollSeed=4294967296;
  await assertFails(store.save(user,invalidRoll,1));
  const tooMany=structuredClone(city);
  tooMany.city.levels.feastingHall=2;
  await assertFails(store.save(user,tooMany,1));
  const legacy=serializeCivilisation(restoreCivilisation({economyVersion:17,buildings:{tavern:3},
    city:{base:{townHall:1,tavern:1},levels:{}},heroes:model.heroes},1000));
  assert.equal(await assertSucceeds(store.save(user,legacy,1)),2);
});

test("modern city saves accept training above slot ten only if the Barracks exists",async()=>{
 const user="expanded-barracks-owner", store=firestoreVillageStore(sdk,auth(user));
 const raw={economyVersion:17,buildings:{rallyStation:1},city:{
   base:{townHall:1,rallyStation:1,barracks:11},barracks:Array(11).fill(1),levels:{}
 },training:{11:{id:"warrior",count:1,finishesAt:5000}}};
 const city=serializeCivilisation(restoreCivilisation(raw,1000));
 assert.equal(city.training[11].count,1);
 assert.equal(await assertSucceeds(store.save(user,city,0)),1);
 const invalid=structuredClone(city);
 invalid.training[12]=invalid.training[11];
 await assertFails(store.save(user,invalid,1));
});

test("cloud hero saves accept legitimate XP and points above the old maximum",async()=>{
 const user="high-level-hero-owner", store=firestoreVillageStore(sdk,auth(user));
 const raw={economyVersion:17,buildings:{tavern:1},city:{base:{townHall:1,tavern:1},levels:{feastingHall:1}},
    heroes:{reed:{xp:62_500,role:"idle",baseLevel:1,rollSeed:100,points:{politics:50,attack:0,intelligence:0}}}};
 const city=serializeCivilisation(restoreCivilisation(raw,1000));
 assert.equal(city.heroes.reed.xp,62_500);
 assert.equal(await assertSucceeds(store.save(user,city,0)),1);
 const invalid=structuredClone(city);
 invalid.heroes.reed.points.attack=1;
 await assertFails(store.save(user,invalid,1));
});
