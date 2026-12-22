import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation,resourceCap} from "../script/axolotl-civilisation-core.mjs";
import {dispatchResourceExpedition,resourceExpeditionQuote,lootCapacity,dispatchDungeon} from "../script/axolotl-civilisation-expeditions.mjs";
import {WORLD_SIZE,TERRAIN_VERSION,DUNGEON_TILES,worldCity,resourceTile,legacyResourceTile} from "../script/axolotl-civilisation-world-map.mjs";
const at=1_000_000,city={x:16,y:16},home=worldCity(city);
const seed=()=>restoreCivilisation({economyVersion:8,buildings:{rallyStation:1},troops:{warrior:12},resources:{food:100,wood:20,stone:100,iron:100,gold:100}},at);
const coords=[];for(let x=0;x<WORLD_SIZE;x++)for(let y=0;y<WORLD_SIZE;y++)coords.push({x,y});
const target=coords.find(p=>resourceTile(p.x,p.y,city)?.resource==="wood");
const plain=coords.find(p=>resourceTile(p.x,p.y,city)?.type==="plains");
test("resource expeditions validate real resource tiles and available army; dungeon tile remains distinct",()=>{
 const state=seed();
 for(const p of [undefined,plain,home,{x:-1,y:2},{x:"9",y:2},DUNGEON_TILES[0]])assert.equal(dispatchResourceExpedition(state,{warrior:1},at,p,city),false);
 for(const troops of [{dragon:1},{warrior:13},{warrior:1.5},{warrior:-1},{}])assert.equal(resourceExpeditionQuote(state,troops,target,city),null);
 const q=resourceExpeditionQuote(state,{warrior:3},target,city);
 assert.ok(q.travelMs>=30000);assert.ok(q.quantity>0&&q.quantity<=lootCapacity(state,{warrior:3}));
 assert.ok(dispatchResourceExpedition(state,{warrior:3},at,target,city));
 assert.equal(state.troops.warrior,9);
 assert.equal(dispatchDungeon(state,1,{warrior:2},at),false);
});
test("persisted outbound and return runs deliver cargo and complete once, after arrival home",()=>{
 let state=seed();dispatchResourceExpedition(state,{warrior:3},at,target,city);
 const {arrivesAt,route}=state.expeditions.march;
 state=restoreCivilisation(serializeCivilisation(state,at+2000),at+2000);
 assert.equal(state.expeditions.march.arrivesAt,arrivesAt);
 advanceCivilisation(state,arrivesAt);
 const report=state.expeditions.lastResource;
 assert.equal(report.completedAt,undefined);assert.equal(report.resource,"wood");
 assert.equal(state.resources.wood,20);assert.equal(state.troops.warrior,9);assert.equal(state.expeditions.lastBattle,null);
 state=restoreCivilisation(serializeCivilisation(state,arrivesAt),arrivesAt+1000);
 assert.equal(state.expeditions.march.returnsAt,arrivesAt+route.travelMs);
 advanceCivilisation(state,report.homeAt);
 assert.equal(state.expeditions.lastResource.completedAt,report.homeAt);
 assert.equal(state.expeditions.lastResource.id,report.id);
 assert.equal(state.resources.wood,20+report.loot.wood);
 assert.equal(state.expeditions.march,null);assert.equal(state.troops.warrior,12);
 state=restoreCivilisation(serializeCivilisation(state,report.homeAt),report.homeAt+5000);
 advanceCivilisation(state,report.homeAt+6000);
 assert.equal(state.resources.wood,20+report.loot.wood);assert.equal(state.troops.warrior,12);
});


test("new frontier gathering keeps an exact non-sector-centered origin and the map version",()=>{
 const exact={worldX:201,worldY:194};
 const frontier=coords.find(p=>p.x>195&&p.x<230&&p.y>187&&p.y<220&&resourceTile(p.x,p.y,exact)?.resource==="wood");
 assert.ok(frontier);
 let state=seed();
 assert.ok(dispatchResourceExpedition(state,{warrior:2},at,frontier,exact));
 const {route,arrivesAt}=state.expeditions.march;
 assert.deepEqual([route.fromX,route.fromY],[201,194]);
 assert.equal(route.terrainVersion,TERRAIN_VERSION);
 state=restoreCivilisation(serializeCivilisation(state),at+1000);
 assert.deepEqual(state.expeditions.march.route,route);
 advanceCivilisation(state,arrivesAt);
 assert.deepEqual(state.expeditions.lastResource.route,route);
 const homeAt=state.expeditions.lastResource.homeAt;
 state=restoreCivilisation(serializeCivilisation(state),arrivesAt+1000);
 advanceCivilisation(state,homeAt);
 assert.equal(state.troops.warrior,12);
 assert.equal(state.expeditions.lastResource.completedAt,homeAt);
 assert.ok(state.expeditions.lastResource.loot.wood>0);
});

test("untagged old gathering routes preserve their original resource and army after terrain changes",()=>{
 const target=coords.find(p=>{
  const was=legacyResourceTile(p.x,p.y,city),current=resourceTile(p.x,p.y,city);
  return was?.resource&&was.resource!==current?.resource;
 });
 assert.ok(target,"at least one old valley is changed by the frontier map");
 const legacy=legacyResourceTile(target.x,target.y,city);
 const route={fromX:home.x,fromY:home.y,toX:target.x,toY:target.y,departedAt:at,travelMs:30_000};
 const arrivesAt=at+route.travelMs, homeAt=arrivesAt+route.travelMs;
 const fresh=seed();fresh.resources[legacy.resource]=25;fresh.troops.warrior=11;
 fresh.expeditions.march={kind:"resource",level:legacy.level,arrivesAt,route,troops:{warrior:1},quantity:40};
 let state=restoreCivilisation(serializeCivilisation(fresh),at+1000);
 assert.deepEqual(state.expeditions.march.route,route);
 advanceCivilisation(state,arrivesAt);
 assert.equal(state.expeditions.lastResource.resource,legacy.resource);
 state=restoreCivilisation(serializeCivilisation(state),arrivesAt+1000);
 advanceCivilisation(state,homeAt);
 assert.equal(state.expeditions.lastResource.loot[legacy.resource],40);
 assert.equal(state.troops.warrior,12);
 assert.equal(state.expeditions.march,null);
 const complete=restoreCivilisation(serializeCivilisation(state),homeAt);
 assert.equal(complete.expeditions.lastResource.completedAt,homeAt);
});

test("classic Solo active valley gathering returns supplies above the passive production cap, preserved after reload",()=>{
 const opts={upgradeAcademy:true,soloLoyalty:true,classicHousing:true,classicResources:true,fastSolo:true};
 let state=restoreCivilisation({economyVersion:17,lastTickAt:at,buildings:{townHall:1,rallyStation:1},troops:{worker:12},resources:{food:10000,wood:800,stone:0,iron:0,gold:0}},at,opts);
 assert.equal(resourceCap(state,"wood"),600);
 const q=resourceExpeditionQuote(state,{worker:3},target,city,{chargeFood:true});assert.ok(q?.foodAllowed&&q.quantity>0);
 assert.ok(dispatchResourceExpedition(state,{worker:3},at,target,city,{chargeFood:true}));
 advanceCivilisation(state,at+q.travelMs);assert.equal(state.resources.wood,800);assert.equal(state.troops.worker,9);
 advanceCivilisation(state,at+2*q.travelMs-1);assert.equal(state.resources.wood,800);
 advanceCivilisation(state,at+2*q.travelMs);assert.equal(state.resources.wood,800+q.quantity);assert.equal(state.troops.worker,12);
 assert.equal(state.expeditions.lastResource.loot.wood,q.quantity);
 state=restoreCivilisation(serializeCivilisation(state),at+2*q.travelMs,opts);
 advanceCivilisation(state,at+2*q.travelMs+5000);assert.equal(state.resources.wood,800+q.quantity);
});
