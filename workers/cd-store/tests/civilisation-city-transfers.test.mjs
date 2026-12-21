import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation} from "../../../script/axolotl-civilisation-core.mjs";
import {advanceCityTransfers,restoreCityTransfers,startCityTransfer,recallCityTransfer,cityTransferQuote} from "../../../script/axolotl-civilisation-city-transfers.mjs";
import {encodeSoloFile,decodeSoloFile} from "../../../script/axolotl-civilisation-solo-files.mjs";
import {freshCampaign} from "../../../script/axolotl-civilisation-solo-campaign.mjs";
import {verifiedWithStorage} from "../civilisation-verified.mjs";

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
test("arrival credits once, overflow comes home, and troops only return at the return deadline",()=>{
 const a=state(), b=state(250,450,0), transport=empty();
 const q=startCityTransfer(transport,x,y,a,{troops,cargo},t);assert.ok(q.ok);
 const get=id=>id===x.uid?a:id===y.uid?b:null, eta=t+q.travelMs;
 let active=load(transport);
 assert.equal(advanceCityTransfers(active,eta-1,get),false);assert.equal(b.resources.wood,450);
 assert.equal(advanceCityTransfers(active,eta,get),true);assert.equal(b.resources.wood,600);
 assert.equal(a.troops.worker,3);assert.deepEqual(active.orders[0].cargo,{wood:350});
 active=load(active);
 assert.equal(advanceCityTransfers(active,eta+1,get),false);assert.equal(b.resources.wood,600);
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
 saved.empire={...saved.empire,cityCapacity:2,cities:[{id:2,x:17,y:16,region:1,state:raw(90,0,0)}]};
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
 saved=payload();assert.equal(saved.empire.cities[0].state.resources.wood,0);
 now=order.arrivesAt-1;
 assert.equal((await call({action:"verified-read"})).campaign.cityTransfers[0].returnsAt,undefined);
 now++;
 readBack=await call({action:"verified-read"});
 assert.equal(readBack.campaign.marches.returning[0].kind,"transport");
 assert.ok(payload().empire.cities[0].state.resources.wood>=500&&payload().empire.cities[0].state.resources.wood<600);
 assert.equal(payload().city.troops.worker,3);
 now=order.arrivesAt+order.route.travelMs;
 readBack=await call({action:"verified-read"});
 assert.equal(payload().city.troops.worker,6);
 assert.ok(payload().empire.cities[0].state.resources.wood>=500&&payload().empire.cities[0].state.resources.wood<600);
 assert.deepEqual(payload().cityTransfers.orders,[]);
 const revision=readBack.campaign.revision;
 assert.equal((await call({action:"verified-read"})).campaign.revision,revision);
});
