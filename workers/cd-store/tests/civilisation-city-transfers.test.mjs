import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation,serializeCivilisation,advanceCivilisation,resourceCap,startCityBuilding} from "../../../script/axolotl-civilisation-core.mjs";
import {advanceCityTransfers,restoreCityTransfers,startCityTransfer,recallCityTransfer,cityTransferQuote} from "../../../script/axolotl-civilisation-city-transfers.mjs";
import {encodeSoloFile,decodeSoloFile} from "../../../script/axolotl-civilisation-solo-files.mjs";
import {freshCampaign} from "../../../script/axolotl-civilisation-solo-campaign.mjs";
import {verifiedWithStorage} from "../civilisation-verified.mjs";
import {MAX_STORAGE} from "../../../script/axolotl-civilisation-storage.mjs";
import {TROOP_MAX} from "../../../script/axolotl-civilisation-training.mjs";

const t=1_800_000_000_000;
const x={uid:1,label:"City 1",worldX:160,worldY:160,region:1},y={uid:2,label:"City 2",worldX:165,worldY:160,region:1};
const troops={worker:3}, cargo={wood:500};
const opts={upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true};
const raw=(food=200,wood=1000,workers=6)=>({economyVersion:17,resources:{food,wood,stone:0,iron:0,gold:0},buildings:{townHall:1,rallyStation:1},troops:{worker:workers},lastTickAt:t});
const state=(...args)=>restoreCivilisation(raw(...args),t,opts);
const empty=()=>restoreCityTransfers(null);
const load=(orders)=>restoreCityTransfers(structuredClone(orders));

test("requires an owned destination, Rally Spot, at-home troops, capacity and rations",()=>{
 const source=state(), transport=empty(), quote=(changes={})=>cityTransferQuote({origin:x,target:y,state:source,troops,cargo,...changes});
 for(const changes of [{target:null},{target:x},{troops:{}},{troops:{worker:7}},{troops:{catapult:1}},{cargo:{wood:6000}},
                         {cargo:{wood:3.2}},{cargo:{wood:-1}},{cargo:{coins:1}},{cargo:{food:200}}])assert.equal(quote(changes).ok,false);
 const other=structuredClone(source);other.buildings.rallyStation=0;
 assert.equal(quote({state:other}).ok,false);
 const q=startCityTransfer(transport,x,y,source,{troops,cargo},t);
 assert.ok(q.ok);assert.ok(q.foodCost>0);assert.equal(source.troops.worker,3);assert.equal(source.resources.wood,500);
 assert.equal(source.resources.food,200-q.foodCost);
 assert.equal(quote({orders:transport.orders}).ok,false);
});
test("arrival credits once, only absolute-limit overflow comes home, and troops return on the deadline",()=>{
 const a=state(), b=state(250,MAX_STORAGE-150,0), transport=empty();
 const q=startCityTransfer(transport,x,y,a,{troops,cargo},t);assert.ok(q.ok);
 const get=id=>id===x.uid?a:id===y.uid?b:null, eta=t+q.travelMs;
 let active=load(transport);
 assert.equal(advanceCityTransfers(active,eta-1,get),false);assert.equal(b.resources.wood,MAX_STORAGE-150);
 assert.equal(advanceCityTransfers(active,eta,get),true);assert.equal(b.resources.wood,MAX_STORAGE);
 assert.equal(a.troops.worker,3);assert.deepEqual(active.orders[0].cargo,{wood:350});
 active=load(active);
 assert.equal(advanceCityTransfers(active,eta+1,get),false);assert.equal(b.resources.wood,MAX_STORAGE);
 assert.equal(advanceCityTransfers(active,eta+q.travelMs,get),true);
 assert.equal(a.troops.worker,6);assert.equal(a.resources.wood,850);assert.deepEqual(active.orders,[]);
});
test("recall does not deliver; unknown recall is harmless; lost destination returns cargo; lost origin forfeits it",()=>{
 for(const scenario of ["recall","lost destination","lost origin"]){
  const a=state(), b=state(250,9,0), transport=empty(), q=startCityTransfer(transport,x,y,a,{troops,cargo},t);assert.ok(q.ok);
  const eta=t+q.travelMs, get=id=>id===1?a:scenario==="lost destination"?null:b;
  assert.equal(recallCityTransfer(transport,999,eta,t+1),false);
  assert.equal(recallCityTransfer(transport,1,eta+1,t+1),false);
  if(scenario==="recall"){assert.equal(recallCityTransfer(transport,1,eta,t+1),true);assert.equal(recallCityTransfer(transport,1,eta,t+2),false);}
  advanceCityTransfers(load(transport),eta+q.travelMs,get,id=>scenario!=="lost origin"||id!==1);
  assert.equal(b.resources.wood,9);
  assert.equal(a.resources.wood,scenario==="lost origin"?500:1000);
  assert.equal(a.troops.worker,scenario==="lost origin"?3:6);
 }
});
test("Solo file includes live transfers through round trip and rejects malformed state",()=>{
 const f=freshCampaign("peaceful",t), transport=empty(),a=state(), q=startCityTransfer(transport,x,y,a,{troops,cargo},t);assert.ok(q.ok);
 f.cityTransfers=transport;
 const back=decodeSoloFile(encodeSoloFile(f));
 assert.deepEqual(back.cityTransfers,transport);
 assert.equal(restoreCityTransfers({orders:[{...transport.orders[0],cargo:{wood:-1}}]}).orders.length,0);
 assert.throws(()=>encodeSoloFile({...f,cityTransfers:[]}));
});
test("verified orders use owned cities and persist delivery and return exactly once",async()=>{
 const root="projects/example/databases/(default)/documents", key="civilisationVerified/alice", other="civilisationVerified/bob";
 const docs=new Map([["users/alice",{updateTime:"existing",fields:{status:{stringValue:"active"}}}],["users/bob",{updateTime:"existing",fields:{status:{stringValue:"active"}}}]]);
 let now=t, serial=0, cmdCount=0;
 const read=async id=>structuredClone(docs.get(id)??null);
 const commit=async writes=>{
  for(const op of writes){const path=(op.verify??op.update.name).slice(root.length+1), old=docs.get(path);
    if(op.currentDocument.exists===false?old:old?.updateTime!==op.currentDocument.updateTime)return false;
  }
  for(const op of writes)if(op.update)docs.set(op.update.name.slice(root.length+1),{updateTime:String(++serial),fields:structuredClone(op.update.fields)});
  return true;
 };
 const call=(input,uid="alice")=>verifiedWithStorage({read,commit,root,uid,input,clock:()=>now});
 const payload=()=>JSON.parse(docs.get(key).fields.payload.stringValue);
 const command=(revision,command,args,uid)=>call({action:"verified-command",revision,command,args,requestId:"00000000-0000-4000-8000-"+String(++cmdCount).padStart(12,"0")},uid);
 await call({action:"verified-start",difficulty:"peaceful"});
 await call({action:"verified-start",difficulty:"peaceful"},"bob");
 let saved=payload();
 saved.city=raw();
 saved.empire={...saved.empire,cityCapacity:2,cities:[{id:2,x:17,y:16,region:1,state:raw(90,450,0)}]};
 docs.get(key).fields.payload.stringValue=JSON.stringify(saved);
 let readBack=await call({action:"verified-read"}), active=readBack.campaign.expansion.active;
 const targetId=readBack.campaign.expansion.cities[1].uid, request={sourceId:active,targetId,troops,cargo};
 const bobBefore=structuredClone(docs.get(other));
 await assert.rejects(command(readBack.campaign.revision,"cityTransfer",{...request,sourceId:targetId}),{status:409});
 await assert.rejects(command(readBack.campaign.revision,"cityTransfer",{...request,targetId:999998}),{status:409});
 await assert.rejects(command(readBack.campaign.revision,"cityTransfer",{...request,troops:{worker:7}}),{status:409});
 await assert.rejects(command(1,"cityTransfer",request,"bob"),{status:409});
 readBack=await command(readBack.campaign.revision,"cityTransfer",request);
 assert.deepEqual(docs.get(other),bobBefore);
 assert.equal(readBack.campaign.city.troops.worker,3);
 const order=readBack.campaign.cityTransfers[0];
 assert.equal(readBack.campaign.marches.outgoing[0].kind,"transport");
 saved=payload();assert.equal(saved.empire.cities[0].state.resources.wood,450);
 now=order.arrivesAt-1;
 assert.equal((await call({action:"verified-read"})).campaign.cityTransfers[0].returnsAt,undefined);
 now++;
 readBack=await call({action:"verified-read"});
 assert.equal(readBack.campaign.marches.returning[0].kind,"transport");
 assert.ok(payload().empire.cities[0].state.resources.wood>=950&&payload().empire.cities[0].state.resources.wood<1000);
 assert.equal(payload().city.troops.worker,3);
 now=order.arrivesAt+order.route.travelMs;
 readBack=await call({action:"verified-read"});
 assert.equal(payload().city.troops.worker,6);
 assert.ok(payload().empire.cities[0].state.resources.wood>=950&&payload().empire.cities[0].state.resources.wood<1000);
 assert.deepEqual(payload().cityTransfers.orders,[]);
 const revision=readBack.campaign.revision;
 assert.equal((await call({action:"verified-read"})).campaign.revision,revision);
 // A real authoritative Reinforce command is distinct and accepts optional cargo.
 saved=payload();saved.empire.cities[0].state.resources.wood=1000;
 docs.get(key).fields.payload.stringValue=JSON.stringify(saved);
 readBack=await call({action:"verified-read"});
 await assert.rejects(command(readBack.campaign.revision,"cityReinforce",{...request,targetId:999999}),{status:409});
 readBack=await command(readBack.campaign.revision,"cityReinforce",{...request,troops:{worker:2},cargo:{wood:100}});
 assert.equal(readBack.campaign.marches.outgoing[0].kind,"reinforce");
 const reinforce=readBack.campaign.cityTransfers[0];now=reinforce.arrivesAt;
 readBack=await call({action:"verified-read"});
 assert.equal(payload().city.troops.worker,4);
 assert.equal(payload().empire.cities[0].state.troops.worker,2);
 assert.equal(payload().empire.cities[0].state.resources.wood,1100);
 assert.deepEqual(payload().cityTransfers.orders,[]);
 assert.deepEqual(docs.get(other),bobBefore);
 now+=reinforce.route.travelMs;
 await call({action:"verified-read"});
 assert.equal(payload().city.troops.worker,4);assert.equal(payload().empire.cities[0].state.troops.worker,2);

});

test("ration weight is reserved before the cargo quote; transfer is round trip and reinforce is one way",()=>{
 const source=state(10000,20000,6);
 const q=cityTransferQuote({origin:x,target:y,state:source,troops,cargo});
 const rein=cityTransferQuote({origin:x,target:y,state:source,troops,cargo,kind:"reinforce"});
 assert.ok(q.ok&&rein.ok);
 assert.equal(q.capacity,q.carryingCapacity-q.foodCost);
 assert.equal(rein.capacity,rein.carryingCapacity-rein.foodCost);
 assert.equal(rein.travelMs,q.travelMs);
 assert.ok(rein.foodCost<q.foodCost&&rein.capacity>q.capacity);
 assert.equal(cityTransferQuote({origin:x,target:y,state:source,troops,cargo:{wood:q.capacity+1}}).ok,false);
 assert.equal(cityTransferQuote({origin:x,target:y,state:source,troops,cargo:{wood:q.capacity}}).ok,true);
 assert.equal(cityTransferQuote({origin:x,target:y,state:source,troops,cargo:{},kind:"reinforce"}).ok,true);
 assert.equal(cityTransferQuote({origin:x,target:y,state:source,troops,cargo:{}}).ok,false);
 assert.equal(cityTransferQuote({origin:x,target:y,state:state(0),troops,cargo,kind:"reinforce"}).ok,false);
 assert.equal(cityTransferQuote({origin:x,target:y,state:source,troops,cargo:{food:10000},kind:"reinforce"}).ok,false);
});

test("Reinforce delivers cargo and stations troops once, persists an empty troop-only shipment",()=>{
 for(const cargo of [{wood:500},{}]){
  const a=state(),b=state(250,0,0),transport=empty();
  const q=startCityTransfer(transport,x,y,a,{troops,cargo,kind:"reinforce"},t);assert.ok(q.ok);
  const eta=t+q.travelMs,get=id=>id===1?a:b;
  let active=load(transport);assert.deepEqual(active,transport);
  assert.equal(advanceCityTransfers(active,eta-1,get),false);
  assert.equal(a.troops.worker,3);assert.equal(b.troops.worker,0);
  assert.equal(advanceCityTransfers(active,eta,get),true);
  assert.equal(b.troops.worker,3);assert.equal(b.resources.wood,cargo.wood??0);
  assert.equal(a.resources.food,200-q.foodCost);
  assert.equal(a.troops.worker,3);assert.deepEqual(active.orders,[]);
  active=load(active);assert.equal(advanceCityTransfers(active,eta+q.travelMs,get),false);
  assert.equal(b.troops.worker,3);
 }
});

test("Reinforce cannot fit atomically: waits for paid return food and returns entire shipment once",()=>{
 const a=state(),b=state(250,MAX_STORAGE-150,0),transport=empty();
 const q=startCityTransfer(transport,x,y,a,{troops,cargo,kind:"reinforce"},t);assert.ok(q.ok);
 a.resources.food=0;
 const eta=t+q.travelMs,get=id=>id===1?a:b;
 assert.equal(advanceCityTransfers(transport,eta,get),true);
 assert.equal(transport.orders[0].awaitingRations,true);
 assert.deepEqual(load(transport),transport);
 assert.equal(b.resources.wood,MAX_STORAGE-150);assert.equal(b.troops.worker,0);
 const later=eta+10*q.travelMs;
 assert.equal(advanceCityTransfers(transport,later,get),false);
 a.resources.food=q.foodCost;
 assert.equal(advanceCityTransfers(transport,later,get),true);
 assert.equal(a.resources.food,0);assert.equal(transport.orders[0].returnsAt,later+q.travelMs);
 const active=load(transport);assert.deepEqual(active,transport);
 assert.equal(advanceCityTransfers(active,later+q.travelMs,get),true);
 assert.equal(a.troops.worker,6);assert.equal(a.resources.wood,1000);
 assert.equal(b.resources.wood,MAX_STORAGE-150);assert.equal(b.troops.worker,0);assert.deepEqual(active.orders,[]);
});

test("Reinforce late recall pays only extra round-trip rations, denies without food and cannot duplicate",()=>{
 const a=state(10000),b=state(250,0,0),transport=empty();
 const q=startCityTransfer(transport,x,y,a,{troops,cargo,kind:"reinforce"},t);assert.ok(q.ok);
 const eta=t+q.travelMs,late=eta-1, get=id=>id===1?a:b;
 a.resources.food=0;const before=structuredClone(transport);
 assert.equal(recallCityTransfer(transport,1,eta,late,a),false);assert.deepEqual(transport,before);
 a.resources.food=1000;
 assert.ok(recallCityTransfer(transport,1,eta,late,a));assert.ok(a.resources.food<1000);
 assert.equal(recallCityTransfer(transport,1,eta,late,a),false);
 advanceCityTransfers(load(transport),late+q.travelMs,get);
 assert.equal(a.troops.worker,6);assert.equal(a.resources.wood,1000);assert.equal(b.troops.worker,0);
});

test("classic incoming cargo crosses production cap and adds to existing overflow; passive production resumes after spending",()=>{
 for(const kind of ["transport","reinforce"])for(const previous of [450,1234]){
  const a=state(),b=state(250,previous,0),transport=empty();
  const q=startCityTransfer(transport,x,y,a,{troops,cargo,kind},t);
  assert.ok(q.ok);assert.equal(resourceCap(b,"wood"),600);assert.equal(a.resources.wood,500);
  const eta=t+q.travelMs,get=id=>id===1?a:b;
  assert.equal(advanceCityTransfers(transport,eta-1,get),false);assert.equal(b.resources.wood,previous);
  assert.equal(advanceCityTransfers(transport,eta,get),true);assert.equal(b.resources.wood,previous+500);
  assert.equal(b.troops.worker,kind==="reinforce"?3:0);
  if(kind==="transport"){assert.deepEqual(transport.orders[0].cargo,{});advanceCityTransfers(transport,eta+q.travelMs,get);assert.equal(a.troops.worker,6);}
  else assert.equal(a.troops.worker,3);
  assert.deepEqual(transport.orders,[]);
  const copy=restoreCivilisation(serializeCivilisation(b),eta,opts);assert.equal(copy.resources.wood,previous+500);
  advanceCivilisation(copy,eta+30000,{unlimitedOffline:true});assert.equal(copy.resources.wood,previous+500,"above-cap stock preserved, no passive production");
  // Spend through real build requests until below the passive cap.
  copy.resources.stone=1000;copy.resources.iron=1000;copy.resources.food=1000;
  let time=eta+30000;
  for(const plot of [3,4,5]){
   if(copy.resources.wood<resourceCap(copy,"wood"))break;
   assert.ok(startCityBuilding(copy,plot,"house",time,null,{recordTiming:true}));
   time=copy.construction.finishesAt;advanceCivilisation(copy,time,{unlimitedOffline:true});
  }
  // The just-completed construction may have filled production capacity again;
  // debit another actual house at a new plot, then verify production immediately restarts.
  if(copy.resources.wood>=resourceCap(copy,"wood")){assert.ok(startCityBuilding(copy,6,"house",time,null,{recordTiming:true}));}
  const before=copy.resources.wood;
  assert.ok(before<resourceCap(copy,"wood"));
  advanceCivilisation(copy,time+1000,{unlimitedOffline:true});assert.ok(copy.resources.wood>before);
 }
});

test("Reinforce still honors the absolute troop limit and refunds no food or resources on arrival failure",()=>{
 const a=state(),b=state(250,650,TROOP_MAX-2),transport=empty();
 const q=startCityTransfer(transport,x,y,a,{troops,cargo,kind:"reinforce"},t);assert.ok(q.ok);
 const eta=t+q.travelMs,get=id=>id===1?a:b;
 assert.ok(advanceCityTransfers(transport,eta,get));assert.equal(b.resources.wood,650);assert.equal(b.troops.worker,TROOP_MAX-2);
 assert.equal(a.resources.food,200-q.foodCost*2);assert.equal(transport.orders[0].returnsAt,eta+q.travelMs);
 assert.ok(advanceCityTransfers(transport,eta+q.travelMs,get));assert.equal(a.troops.worker,6);assert.equal(a.resources.wood,1000);
});

test("food ration and cargo conservation preserve stock cents above the cap and respect stored sub-cent carry at absolute ceiling",()=>{
 const a=state(10000),b=state(650.37,0,0),transport=empty();
 const q=startCityTransfer(transport,x,y,a,{troops,cargo:{food:100},kind:"reinforce"},t);assert.ok(q.ok);
 assert.equal(a.resources.food,10000-q.foodCost-100);
 advanceCityTransfers(transport,t+q.travelMs,id=>id===1?a:b);
 assert.equal(b.resources.food,750.37);assert.equal(b.troops.worker,3);
 const a2=state(10000),b2=state(MAX_STORAGE-1,0,0),orders=empty();b2.foodCarry=1;
 const q2=startCityTransfer(orders,x,y,a2,{troops,cargo:{food:1}},t);assert.ok(q2.ok);
 advanceCityTransfers(orders,t+q2.travelMs,id=>id===1?a2:b2);
 assert.equal(b2.resources.food,MAX_STORAGE-1);assert.equal(b2.foodCarry,1);assert.deepEqual(orders.orders[0].cargo,{food:1});
 advanceCityTransfers(orders,t+q2.travelMs*2,id=>id===1?a2:b2);
 assert.equal(a2.resources.food,10000-q2.foodCost);assert.equal(a2.troops.worker,6);
});
