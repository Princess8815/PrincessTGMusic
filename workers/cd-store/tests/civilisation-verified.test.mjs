import {encodeSoloFile} from "../../../script/axolotl-civilisation-solo-files.mjs";
import {createSoloAi} from "../../../script/axolotl-civilisation-solo-ai.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {settlementSite} from "../../../script/axolotl-civilisation-settlement.mjs";
import {npcCityAt} from "../../../script/axolotl-civilisation-npc-world.mjs";
import {territoryTile} from "../../../script/axolotl-civilisation-territory.mjs";
import {DUNGEON_TILES} from "../../../script/axolotl-civilisation-world-map.mjs";
import {ANCIENT_CAPITAL,ancientDefense} from "../../../script/axolotl-civilisation-ancient.mjs";
import {CITY_WALL_INDEX} from "../../../script/axolotl-civilisation-city-plots.mjs";
import {CAPITAL} from "../../../script/axolotl-civilisation-empire.mjs";
import {verifiedWithStorage,verifiedCampaignService,verifiedRankWithStorage} from "../civilisation-verified.mjs";
const root="projects/fixture/databases/(default)/documents", path="civilisationVerified/alice";
const START=1700000000000, id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
function fixture(){
 const active={fields:{status:{stringValue:"active"}},updateTime:"user"};
 const docs=new Map([["users/alice",active],["users/bob",active]]);
 let now=START, serial=0, conflicts=0;
 const read=async key=>structuredClone(docs.get(key)??null);
 const commit=async writes=>{
  if(conflicts-->0)return false;
  const short=key=>key.slice(root.length+1);
  for(const write of writes){
   const existing=docs.get(short(write.verify??write.delete??write.update.name)), expected=write.currentDocument;
   if(expected.exists===false?existing:existing?.updateTime!==expected.updateTime)return false;
  }
  for(const w of writes)if(w.update)docs.set(short(w.update.name),{updateTime:String(++serial),fields:structuredClone(w.update.fields)});
  for(const w of writes)if(w.delete)docs.delete(short(w.delete));
  return true;
 };
 const call=(input,uid="alice")=>verifiedWithStorage({read,commit,root,uid,input,clock:()=>now});
 const load=(uid)=>call({action:"verified-read"},uid);
 const start=(uid,difficulty="normal")=>call({action:"verified-start",difficulty},uid);
 const cmd=(revision,n,command,args={},uid)=>call({action:"verified-command",revision,requestId:id(n),command,args},uid);
 const rank=(input,uid="alice")=>verifiedRankWithStorage({read,commit,root,uid,input,clock:()=>now});
 return {docs,call,load,start,cmd,rank,move:ms=>now+=ms,setConflict:n=>conflicts=n,now:()=>now};
}
test("fresh identity starts its own city once and other accounts cannot retrieve it",async()=>{
 const f=fixture(), empty=await f.load();
 assert.equal(empty.campaign,null);
 const first=await f.start();
 assert.equal(first.campaign.revision,1);assert.equal(first.campaign.city.buildings.townHall,1);
 assert.equal(first.campaign.city.classicHousing,true);assert.ok(f.docs.has(path));
 await f.start("alice","hard");
 assert.equal((await f.load()).campaign.difficulty,"normal");
 assert.equal((await f.load("bob")).campaign,null);
 await assert.rejects(f.call({action:"verified-read",uid:"alice"},"bob"),{status:400});
 await assert.rejects(f.load("nobody"),{status:403});
 assert.equal(f.docs.has("civilisationVerified/nobody"),false);
});
test("only known commands are accepted; browser clocks, snapshots, owned items and forged grants are rejected",async()=>{
 const f=fixture();await f.start();
 const payload=f.docs.get(path).fields.payload.stringValue;
 for(const args of [
   {action:"verified-start",difficulty:"normal",snapshot:{resources:{gold:9000}}},
   {action:"verified-command",revision:1,requestId:id(1),command:"grant",args:{resources:500}},
   {action:"verified-command",revision:1,requestId:id(2),command:"build",args:{plot:1000,id:"house"}},
   {action:"verified-command",revision:1,requestId:id(3),command:"build",args:{plot:12,id:"house",cost:0}},
   {action:"verified-command",revision:1,requestId:id(4),command:"train",args:{id:"warrior",slot:1,qty:9000}},
   {action:"verified-command",revision:1,requestId:id(5),command:"tax",args:{rate:10},now:Date.now()+1e10},
   {action:"verified-command",revision:1,requestId:id(6),command:"__proto__",args:{}},
 ])await assert.rejects(f.call(args),{status:400});
 assert.equal(f.docs.get(path).fields.payload.stringValue,payload);
});
test("build quotes, resources and completion run on the server; duplicate retries and stale tabs cannot spend twice",async()=>{
 const f=fixture();const start=await f.start();
 const state=start.campaign.city;
 const road=state.city.plan.roads[0]+1;
 await assert.rejects(f.cmd(1,1,"build",{id:"house",plot:road}),{status:409});
 const plot=20;f.setConflict(1);
 const built=await f.cmd(1,2,"build",{id:"house",plot});
 const job=built.campaign.city.construction;
 assert.equal(job.id,"house");assert.equal(job.plot,plot);
 assert.ok(built.campaign.city.resources.wood<state.resources.wood);assert.ok(job.finishesAt>f.now());
 assert.equal((await f.cmd(1,2,"build",{id:"house",plot})).campaign.revision,2);
 await assert.rejects(f.cmd(1,2,"build",{id:"house",plot:24}),{status:409});
 await assert.rejects(f.cmd(1,3,"tax",{rate:12}),{status:409});
 f.move(job.finishesAt-f.now()-1000);
 assert.equal((await f.load()).campaign.city.city.lots[plot],undefined);
 f.move(1000);
 assert.equal((await f.load()).campaign.city.city.lots[plot].level,1);
 const changed=await f.cmd(2,4,"tax",{rate:12});
 assert.equal(changed.campaign.revision,3);assert.equal(changed.campaign.city.taxRate,12);
 await assert.rejects(f.cmd(2,5,"train",{id:"warrior",slot:1,qty:1}),{status:409});
});
test("construction cannot progress while paused; loading a second browser continues the same Firebase campaign",async()=>{
 const f=fixture();await f.start();
 const ordered=await f.cmd(1,1,"field",{id:"farm",index:null});
 const paused=await f.cmd(2,2,"pause");assert.ok(paused.campaign.paused);
 f.move(60*60*1000);
 const reopen=await f.load();
 assert.equal(reopen.campaign.gameNow,paused.campaign.gameNow);
 assert.equal(reopen.campaign.city.buildings.farm,0);
 await assert.rejects(f.cmd(3,3,"gather",{resource:"wood"}),{status:409});
 await f.cmd(3,4,"resume");f.move(ordered.campaign.city.construction.finishesAt-paused.campaign.gameNow+2000);
 assert.equal((await f.load()).campaign.city.buildings.farm,1);
});
test("rate limits use verified service time and direct Firestore access is denied",async()=>{
 const f=fixture();await f.start();
 patchServer(f,row=>{row.city.resources.wood=50;});
 await f.cmd(1,1,"gather",{resource:"wood"});
 await assert.rejects(f.cmd(2,2,"gather",{resource:"wood"}),{status:429});
 f.move(1000);await f.cmd(2,2,"gather",{resource:"wood"});
 const rules=readFileSync(new URL("../../../security/firestore.rules",import.meta.url),"utf8");
 assert.ok(rules.split(/\s+/).join(" ").includes("match /civilisationVerified/{uid} { allow read, write: if false; }"));
 await assert.rejects(verifiedCampaignService({STORE_MODE:"live",FIREBASE_PROJECT:"test",REWARD_FIREBASE_PROJECT:"test"},{action:"verified-read"}),{status:503});
 await assert.rejects(verifiedCampaignService({CIVILISATION_VERIFIED:"yes",STORE_MODE:"live",FIREBASE_PROJECT:"test",REWARD_FIREBASE_PROJECT:"test"},{action:"verified-read",idToken:"invalid"}));
});

test("starter quest rewards are checked on the server and granted exactly once",async()=>{
 const f=fixture();await f.start();
 await assert.rejects(f.cmd(1,1,"claim",{id:"first-farm"}),{status:409});
 await assert.rejects(f.cmd(1,2,"claim",{id:"first-home"}),{status:409});
 const order=await f.cmd(1,3,"build",{id:"house",plot:20});
 f.move(order.campaign.city.construction.finishesAt-f.now()+1000);
 const before=await f.load();
 assert.equal(before.campaign.quest.ready,true);
 const claimed=await f.cmd(2,4,"claim",{id:"first-home"});
 assert.equal(claimed.campaign.quest.id,"first-farm");
 assert.equal(claimed.campaign.city.resources.wood,before.campaign.city.resources.wood+20);
 assert.equal((await f.cmd(2,4,"claim",{id:"first-home"})).campaign.city.resources.wood,claimed.campaign.city.resources.wood);
 await assert.rejects(f.cmd(3,5,"claim",{id:"first-home"}),{status:409});
});

test("dungeon target, march food and resolution are controlled by the command service",async()=>{
 const f=fixture();await f.start();
 await assert.rejects(f.cmd(1,1,"dungeon",{level:1,troops:{warrior:2}}),{status:409});
 const row=f.docs.get(path), serverState=JSON.parse(row.fields.payload.stringValue);
 serverState.city.buildings.rallyStation=1;
 serverState.city.troops.warrior=120;
 serverState.city.resources.food=50_000;
 row.fields.payload.stringValue=JSON.stringify(serverState);
 await assert.rejects(f.cmd(1,2,"dungeon",{level:1,troops:{warrior:121}}),{status:409});
 const sent=await f.cmd(1,3,"dungeon",{level:1,troops:{warrior:100}});
 assert.equal(sent.campaign.world.protected,true);
 const order=sent.campaign.city.expeditions.march;
 assert.equal(order.troops.warrior,100);
 assert.equal(sent.campaign.city.troops.warrior,20);
 assert.ok(sent.campaign.city.resources.food<50_000);
 assert.equal((await f.load()).campaign.city.expeditions.lastBattle,null);
 f.move(order.arrivesAt-f.now());
 const after=await f.load();
 assert.equal(after.campaign.city.expeditions.lastBattle.won,true);
 assert.equal(after.campaign.world.protected,true);
});

function patchServer(f,fn){
 const row=f.docs.get(path), state=JSON.parse(row.fields.payload.stringValue);
 fn(state);row.fields.payload.stringValue=JSON.stringify(state);
}
test("server truce holds after long catch-up and player scout does not end it",async()=>{
 const f=fixture();await f.start("alice","hard");
 patchServer(f,r=>{r.city.buildings.rallyStation=1;r.city.troops.scout=20;r.city.resources.food=100000;});
 const launched=await f.cmd(1,92,"rival",{id:"rival-1",kind:"scout",troops:{scout:10}});
 assert.equal(launched.campaign.world.protected,true);
 assert.equal(launched.campaign.city.troops.scout,10);
 assert.ok(launched.campaign.world.rivalMarch.arrivesAt>f.now());
 f.move(8*60*60*1000);
 let view;
 for(let i=0;i<4;i++){view=(await f.load()).campaign;if(!view.catchingUp)break;}
 assert.equal(view.catchingUp,false);
 assert.ok(view.world.protected);assert.equal(view.world.incoming.length,0);
 assert.ok(view.world.reports.some(report=>report.type==="scoutAttack"));
 assert.equal(view.world.rivalMarch,null);
});

test("successful NPC reconnaissance is required before a raiding army; intel is not exposed before arrival",async()=>{
 const f=fixture();await f.start();
 patchServer(f,r=>{
   r.ai.protectionActive=false;r.ai.protectionEndedBy="attack";r.ai.protectionEndedAt=START;
   r.ai.nextAttack=START+60_000;r.ai.nextTick=START+20*60_000;r.ai.nextAlliance=r.ai.nextTick;r.ai.nextPlan=r.ai.nextTick;
   r.ai.rivals[0].tier=6;r.ai.rivals[0].power=2200;
 });
 f.move(60_001);
 let view=(await f.load()).campaign;
 assert.equal(view.world.incoming.length,0);assert.equal(view.world.reports.length,0);
 assert.ok(!Object.hasOwn(view.world,"scouts"));
 f.move(30_000);
 view=(await f.load()).campaign;
 assert.ok(view.world.reports.some(report=>report.type==="scoutDefense"));
 assert.equal(view.world.incoming.length,1);
 assert.ok(view.world.incoming[0].arrivesAt-f.now()<=48_000,"new incoming marches take 10% of their previous travel time");
 assert.ok(!Object.hasOwn(view.world.incoming[0],"troops"));
 assert.ok(!Object.hasOwn(view.world.incoming[0],"strength"));
 f.move(view.world.incoming[0].arrivesAt-f.now()+1);
 view=(await f.load()).campaign;
 assert.equal(view.world.incoming.length,0);
 assert.ok(view.world.reports.some(report=>report.type==="raid"||report.type==="siege"));
});

test("rival attacks and diplomacy use one command path without client troop or prestige grants",async()=>{
 const f=fixture();await f.start();
 await assert.rejects(f.cmd(1,1,"diplomacy",{command:"found",value:"Test guild"}),error=>error.status===409&&/Embassy/.test(error.message));
 patchServer(f,r=>{r.city.buildings.rallyStation=1;r.city.troops.warrior=20;r.city.resources.food=100000;});
 await assert.rejects(f.cmd(1,3,"rival",{id:"rival-1",kind:"attack",troops:{warrior:21}}),{status:409});
 const march=await f.cmd(1,4,"rival",{id:"rival-1",kind:"attack",troops:{warrior:10}});
 assert.equal(march.campaign.world.protected,false);assert.equal(march.campaign.city.troops.warrior,10);
 assert.equal(march.campaign.world.rivalMarch.kind,"attack");
 f.move(march.campaign.world.rivalMarch.arrivesAt-f.now()+1);
 const result=await f.load();
 assert.ok(result.campaign.world.reports.some(item=>item.type==="playerAttack"));
});

test("the server spends medals once, checks settlers and Plains, and keeps independently saved cities",async()=>{
 const f=fixture();await f.start("alice","peaceful");
 await assert.rejects(f.cmd(1,1,"unlockCity"),{status:409});
 patchServer(f,r=>{
  r.empire.medals.cross=2;r.city.prestige=120;r.city.troops.worker=260;r.city.buildings.rallyStation=1;
  Object.assign(r.city.resources,{wood:12000,stone:12000,food:12000,iron:12000,gold:12000});
  r.city.techLevels.agriculture=2;
 });
 const unlock=await f.cmd(1,2,"unlockCity");
 assert.equal(unlock.campaign.crossMedals,0);assert.equal(unlock.campaign.expansion.unlock.open,1);
 assert.equal((await f.cmd(1,2,"unlockCity")).campaign.expansion.unlock.open,1);
 const options=[];
 for(let y=83;y<90;y++)for(let x=83;x<90;x++)if(settlementSite({roster:[CAPITAL],place:CAPITAL,target:{x,y}}))options.push({x,y});
 assert.ok(options.length);
 const [site]=options;
 await assert.rejects(f.cmd(2,3,"foundCity",{x:82,y:82}),{status:409});
 const march=await f.cmd(2,4,"foundCity",site);
 assert.equal(march.campaign.city.troops.worker,10);assert.equal(march.campaign.expansion.cities.length,1);
 assert.equal(march.campaign.expansion.settlement.target.worldX,site.x);
 f.move(march.campaign.expansion.settlement.arrivesAt-f.now()+1);
 const arrival=await f.load();
 assert.equal(arrival.campaign.expansion.cities.length,2);
 const uid=arrival.campaign.expansion.cities[1].uid;
 const child=await f.cmd(3,5,"selectCity",{id:uid});
 assert.equal(child.campaign.expansion.active,uid);
 assert.equal(child.campaign.city.techLevels.agriculture,2);
 assert.equal(child.campaign.city.troops.worker,250);
 assert.equal(child.campaign.city.resources.gold,5000);
 await f.cmd(4,6,"tax",{rate:20});
 const parent=await f.cmd(5,7,"selectCity",{id:1});
 assert.equal(parent.campaign.city.taxRate,0);
 assert.equal(parent.campaign.expansion.cities.length,2);
 assert.equal((await f.cmd(6,8,"selectCity",{id:uid})).campaign.city.taxRate,20);
 patchServer(f,r=>{
  for(const city of [r.city,r.empire.cities[0].state]){
   city.buildings.rallyStation=1;city.troops.scout=150;city.resources.food=20000;
  }
 });
 const target=(await f.load()).campaign.world.npcSites[0];
 const args={x:target.x,y:target.y,kind:"scout",hero:"",troops:{scout:30}};
 const sentChild=(await f.cmd(7,9,"rivalTile",args)).campaign;
 assert.equal(sentChild.world.rivalMarch.origin,uid);
 const selected=(await f.cmd(sentChild.revision,10,"selectCity",{id:1})).campaign;
 assert.equal(selected.world.rivalMarch,null);
 const sentCapital=(await f.cmd(selected.revision,11,"rivalTile",args)).campaign;
 assert.equal(sentCapital.world.rivalMarch.origin,1);
 f.move(1000);
 const visible=(await f.load()).campaign;
 assert.deepEqual(visible.marches.outgoing.map(o=>o.cityId).sort((a,b)=>a-b),[1,uid]);
 const childRow=visible.marches.outgoing.find(o=>o.cityId===uid);
 const argsFor={cityId:uid,slot:childRow.slot,arrivesAt:childRow.arrivesAt};
 await assert.rejects(f.cmd(visible.revision,112,"recallOrder",{...argsFor,cityId:999}),{status:409});
 await assert.rejects(f.cmd(visible.revision,113,"recallOrder",{...argsFor,arrivesAt:childRow.arrivesAt+1}),{status:409});
 const recalled=(await f.cmd(visible.revision,12,"recallOrder",argsFor)).campaign;
 assert.equal(recalled.expansion.active,1);
 assert.equal(recalled.world.rivalMarch.returnsAt,undefined);
 assert.equal(recalled.marches.outgoing[0].cityId,1);
 assert.equal(recalled.marches.returning[0].cityId,uid);
 await assert.rejects(f.cmd(recalled.revision,114,"recallOrder",argsFor),{status:409});
 const backToChild=(await f.cmd(recalled.revision,13,"selectCity",{id:uid})).campaign;
 assert.equal(backToChild.world.rivalMarch.origin,uid);
 assert.ok(backToChild.world.rivalMarch.returnsAt);
});

test("public scores ignore all client saves and are projected from committed verified progress",async()=>{
 const f=fixture();
 f.docs.set("users/alice/civilisationSoloBackups/continue",{fields:{prestige:{integerValue:"1000000"}}});
 const publish={action:"verified-rank-publish",alias:"Alice Axolotl"};
 await assert.rejects(f.rank(publish),{status:409});
 await assert.rejects(f.rank({...publish,prestige:1000000}),{status:400});
 await assert.rejects(f.rank({...publish,uid:"bob"}),{status:400});
 await f.start();
 await assert.rejects(f.rank(publish),{status:409});
 await f.cmd(1,101,"build",{id:"house",plot:20});
 f.move(100000);
 await f.cmd(2,102,"claim",{id:"first-home"});
 const result=await f.rank(publish);
 assert.ok(result.prestige>0&&result.prestige<1000000);
 const {entries}=await f.rank({action:"verified-rank-list"},"bob");
 assert.deepEqual(entries,[{alias:"Alice Axolotl",prestige:result.prestige,mine:false,rank:1}]);
 await f.rank({action:"verified-rank-remove"},"bob");
 assert.equal((await f.rank({action:"verified-rank-list"})).entries.length,1);
 await f.rank({action:"verified-rank-remove"});
 assert.equal((await f.rank({action:"verified-rank-list"})).entries.length,0);
});

test("verified scores publish only to the campaign difficulty and rank independently",async()=>{
 const f=fixture();
 const list=(difficulty,uid="alice")=>f.rank({action:"verified-rank-list",difficulty},uid);
 for(const [uid,difficulty,n] of [["alice","easy",301],["bob","hard",302]]){
  await f.start(uid,difficulty);
  await f.cmd(1,n,"build",{id:"house",plot:20},uid);
  f.move(100000);
  await f.cmd(2,n+10,"claim",{id:"first-home"},uid);
  const publish={action:"verified-rank-publish",alias:uid+" Axolotl"};
  await assert.rejects(f.rank({...publish,difficulty:"peaceful"},uid),{status:400});
  assert.equal((await f.rank(publish,uid)).difficulty,difficulty);
 }
 assert.deepEqual((await list("easy")).entries.map(x=>[x.alias,x.rank,x.mine]),[["alice Axolotl",1,true]]);
 assert.deepEqual((await list("hard")).entries.map(x=>[x.alias,x.rank,x.mine]),[["bob Axolotl",1,false]]);
 assert.equal((await list("normal")).entries.length,0);
 assert.equal((await list("peaceful")).entries.length,0);
 await assert.rejects(list("../easy"),{status:400});
 await f.rank({action:"verified-rank-remove",difficulty:"hard"});
 assert.equal((await list("hard")).entries.length,1);
 assert.equal((await list("easy")).entries.length,1);
 await f.rank({action:"verified-rank-remove",difficulty:"easy"});
 assert.equal((await list("easy")).entries.length,0);
 assert.equal((await list("hard")).entries.length,1);
});

test("verified commands enforce the Town Hall gate and the new tutorial reward order",async()=>{
 const f=fixture();const initial=await f.start();
 for(const [i,id] of ["school","embassy"].entries())await assert.rejects(f.cmd(initial.campaign.revision,200+i,"build",{plot:20,id}),{status:409});
 const raw=f.docs.get(path), saved=JSON.parse(raw.fields.payload.stringValue);
 saved.claims=["first-home","first-farm","first-resident","first-wood","first-stone","first-iron","first-storage"];
 Object.assign(saved.city.resources,{wood:6000,stone:5000,food:400,iron:200});
 raw.fields.payload.stringValue=JSON.stringify(saved);
 assert.equal((await f.load()).campaign.quest.id,"first-hall-upgrade");
 await assert.rejects(f.cmd(1,210,"claim",{id:"first-hall-upgrade"}),{status:409});
 const order=await f.cmd(1,211,"build",{plot:0,id:"townHall"});
 f.move(order.campaign.city.construction.finishesAt-f.now()+1000);
 const reward=await f.cmd(2,212,"claim",{id:"first-hall-upgrade"});
 assert.equal(reward.campaign.city.buildings.townHall,2);
 assert.equal(reward.campaign.quest.id,"first-academy");
 // Town Hall 2 alone does not waive the original Classic Academy price.
 patchServer(f,record=>{record.city.resources.wood=2499;});
 await assert.rejects(f.cmd(3,213,"build",{plot:20,id:"school"}),{status:409});
 const price={food:120,wood:2500,stone:1500,iron:200};
 patchServer(f,record=>Object.assign(record.city.resources,price));
 const academy=await f.cmd(3,214,"build",{plot:20,id:"school"});
 assert.equal(academy.campaign.city.construction.id,"school");
 assert.equal(academy.campaign.city.construction.finishesAt-f.now(),48000);
 for(const id of Object.keys(price))assert.equal(academy.campaign.city.resources[id],0);
});

test("server recall returns a dungeon march in the elapsed outbound time without resolving a battle",async()=>{
 const f=fixture();await f.start();
 patchServer(f,r=>{r.city.buildings.rallyStation=1;r.city.troops.warrior=12;r.city.resources.food=1000;});
 const launched=await f.cmd(1,101,"dungeon",{level:1,troops:{warrior:4}});
 assert.equal(launched.campaign.city.expeditions.march.arrivesAt-f.now(),60000);
 f.move(15000);
 const recalled=await f.cmd(2,102,"recall",{});
 assert.equal(recalled.campaign.city.expeditions.march.returnsAt-f.now(),15000);
 assert.equal(recalled.campaign.city.troops.warrior,8);
 f.move(15000);
 const home=(await f.load()).campaign;
 assert.equal(home.city.expeditions.march,null);
 assert.equal(home.city.expeditions.lastBattle,null);
 assert.equal(home.city.troops.warrior,12);
});

test("server rejects a new field when the active Town Hall has no plots left",async()=>{
 const f=fixture();await f.start();
 const doc=f.docs.get(path), record=JSON.parse(doc.fields.payload.stringValue);
 Object.assign(record.city.resources,{wood:1000,food:1000,stone:1000,iron:1000});
 record.city.buildings.farm=13;
 doc.fields.payload.stringValue=JSON.stringify(record);
 await assert.rejects(f.cmd(1,365,"field",{id:"farm",index:null}),{status:409});
 assert.equal((await f.load()).campaign.city.buildings.farm,13);
 assert.equal((await f.load()).campaign.revision,1);
 const upgrade=await f.cmd(1,366,"field",{id:"farm",index:0});
 assert.equal(upgrade.campaign.city.construction.field,0);
});

test("verified hero orders use the live offer, debit gold once, and persist assignment and loyalty",async()=>{
 const f=fixture();await f.start("alice","peaceful");
 const d=f.docs.get(path), record=JSON.parse(d.fields.payload.stringValue);
 record.city.city.base.tavern=1;record.city.buildings.tavern=1;record.city.city.levels.feastingHall=1;record.city.resources.gold=5000;
 d.fields.payload.stringValue=JSON.stringify(record);
 const before=(await f.load()).campaign, offer=before.heroRoster.candidates[0];assert.ok(offer);
 await assert.rejects(f.cmd(before.revision,390,"hire-hero",{id:offer.id,xp:500}),{status:400});
 const hired=(await f.cmd(before.revision,391,"hire-hero",{id:offer.id})).campaign;
 assert.equal(hired.city.resources.gold,before.city.resources.gold-offer.gold);
 const retry=(await f.cmd(before.revision,391,"hire-hero",{id:offer.id})).campaign;
 assert.equal(retry.city.resources.gold,hired.city.resources.gold);
 const mayor=(await f.cmd(hired.revision,392,"assign-hero",{id:offer.id,role:"mayor"})).campaign;
 assert.equal(mayor.city.heroes[offer.id].role,"mayor");
 const reward=(await f.cmd(mayor.revision,393,"reward-hero",{id:offer.id})).campaign;
 assert.ok(reward.city.resources.gold<mayor.city.resources.gold);
 await assert.rejects(f.cmd(reward.revision,394,"reward-hero",{id:offer.id}),{status:409});
 const restored=(await f.load()).campaign;
 assert.equal(restored.city.heroes[offer.id].role,"mayor");
 assert.equal(restored.heroRoster.heroes[0].reward.loyalty,75);
});

test("only an available commander can lead a canonical expedition and earn XP on arrival",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,record=>{
  const city=record.city;city.buildings.rallyStation=1;city.buildings.tavern=1;city.city.base.tavern=1;city.city.levels.feastingHall=1;
  city.troops.warrior=120;city.resources.food=50_000;city.resources.gold=5000;
 });
 const start=(await f.load()).campaign, hero=start.heroRoster.candidates[0].id;
 const hired=(await f.cmd(start.revision,401,"hire-hero",{id:hero})).campaign;
 const id=DUNGEON_TILES.find(site=>site.level===1).id, args={id,hero,troops:{warrior:100}};
 await assert.rejects(f.cmd(hired.revision,402,"expedition",{...args,id:"unknown"}),{status:400});
 const mayor=(await f.cmd(hired.revision,403,"assign-hero",{id:hero,role:"mayor"})).campaign;
 await assert.rejects(f.cmd(mayor.revision,404,"expedition",args),{status:409});
 const idle=(await f.cmd(mayor.revision,405,"assign-hero",{id:hero,role:"idle"})).campaign;
 const sent=(await f.cmd(idle.revision,406,"expedition",args)).campaign;
 assert.equal(sent.city.expeditions.march.hero,hero);
 assert.equal(sent.city.expeditions.march.arrivesAt-f.now(),60_000);
 assert.equal(sent.world.protected,true);
 await assert.rejects(f.cmd(sent.revision,407,"assign-hero",{id:hero,role:"mayor"}),{status:409});
 f.move(60000);
 const arrived=(await f.load()).campaign;
 assert.equal(arrived.city.expeditions.lastBattle.won,true);
 assert.ok(arrived.city.heroes[hero].xp>hired.city.heroes[hero].xp);
});

test("only a server-recorded first dungeon clear yields its one-time quest medal",async()=>{
 const f=fixture();await f.start("alice","easy");
 const params={id:"dungeon-clear-i"};
 await assert.rejects(f.cmd(1,410,"ageQuest",{...params,medals:99}),{status:400});
 await assert.rejects(f.cmd(1,411,"ageQuest",params),{status:409});
 patchServer(f,record=>{record.city.buildings.rallyStation=1;record.city.troops.warrior=120;record.city.resources.food=50_000;});
 const sent=(await f.cmd(1,412,"dungeon",{level:1,troops:{warrior:100}})).campaign;
 f.move(60000);
 const clear=(await f.load()).campaign;
 assert.equal(clear.ageQuests.find(q=>q.id===params.id).status,"ready");
 const claimed=(await f.cmd(sent.revision,413,"ageQuest",params)).campaign;
 assert.equal(claimed.crossMedals,clear.crossMedals+1);
 assert.equal(claimed.ageQuests.find(q=>q.id===params.id).status,"claimed");
 assert.equal((await f.cmd(sent.revision,413,"ageQuest",params)).campaign.crossMedals,claimed.crossMedals);
 await assert.rejects(f.cmd(claimed.revision,414,"ageQuest",params),{status:409});
});

test("public verified Prestige sums committed cities, regardless of active city",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,record=>{
  const child=structuredClone(record.city);child.prestige=45;child.buildings.townHall=2;child.city.base.townHall=2;
  record.city.prestige=75;record.empire={cityCapacity:2,cities:[{id:2,x:17,y:16,region:1,state:child}]};
 });
 const before=(await f.load()).campaign;
 assert.equal(before.totals.prestige,120);
 assert.equal(before.totals.townHall,2);
 const score=await f.rank({action:"verified-rank-publish",alias:"Alice Axolotl"});
 assert.equal(score.prestige,120);assert.equal(Object.hasOwn(score,"townHall"),false);assert.equal(score.difficulty,"easy");
});

test("normal city relief and recovery use the server-owned roster and balances",async()=>{
 const f=fixture();await f.start("alice","peaceful");
 patchServer(f,record=>{
   record.ai.playerAlliance="reed-pact";
   record.city.city.levels.reliefStation=1;
   record.city.buildings.hospital=1;record.city.hospital={wounded:{warrior:4}};
   record.city.troops.warrior=10;record.city.resources.wood=500;record.city.resources.gold=300;
 });
 const initial=(await f.load()).campaign;
 const target=initial.relief.targets[0];assert.ok(target);
 await assert.rejects(f.cmd(1,431,"relief",{targetId:target.id,resource:"wood",amount:10,arrivesAt:0}),{status:400});
 const sent=(await f.cmd(1,432,"relief",{targetId:target.id,resource:"wood",amount:10})).campaign;
 assert.equal(sent.city.resources.wood,initial.city.resources.wood-10);
 assert.ok(sent.relief.orders[0].arrivesAt>f.now());
 const healed=(await f.cmd(sent.revision,433,"heal",{id:"warrior",qty:2})).campaign;
 assert.equal(healed.city.troops.warrior,12);assert.equal(healed.city.resources.gold,296);
 const dismissed=(await f.cmd(healed.revision,434,"dismiss",{id:"warrior",qty:1})).campaign;
 assert.equal(dismissed.city.troops.warrior,11);
 f.move(sent.relief.orders[0].arrivesAt-f.now()-1);
 assert.equal((await f.load()).campaign.relief.history.length,0);
 f.move(1);
 const after=(await f.load()).campaign;
 assert.equal(after.relief.orders.length,0);assert.equal(after.relief.history[0].status,"delivered");
});

test("verified New Game archives the old city and Restore swaps it without accepting snapshot data",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,row=>{row.city.prestige=889;});
 const reset={action:"verified-reset",difficulty:"hard",revision:1};
 await assert.rejects(f.call({...reset,city:{prestige:99}}),{status:400});
 await assert.rejects(f.call(reset,"bob"),{status:409});
 const restarted=(await f.call(reset)).campaign;
 assert.equal(restarted.revision,2);assert.equal(restarted.totals.prestige,0);assert.equal(restarted.difficulty,"hard");
 await assert.rejects(f.call(reset),{status:409});
 const earlier=(await f.call({action:"verified-archive-read"})).previous;
 assert.deepEqual(earlier,{revision:1,difficulty:"easy",prestige:889});
 assert.equal((await f.call({action:"verified-archive-read"},"bob")).previous,null);
 await assert.rejects(f.call({action:"verified-restore",revision:2,archiveRevision:2}),{status:409});
 const restored=(await f.call({action:"verified-restore",revision:2,archiveRevision:1})).campaign;
 assert.equal(restored.revision,3);assert.equal(restored.totals.prestige,889);assert.ok(restored.paused);
 assert.equal((await f.call({action:"verified-archive-read"})).previous.difficulty,"hard");
});

test("a verified campaign may reuse cosmetic road and hall positions only",async()=>{
 const f=fixture(), plan={hall:8,roads:[0,7,21,28]};
 const request={action:"verified-start",difficulty:"easy",plan};
 await assert.rejects(f.call({...request,plan:{...plan,prestige:990}}),{status:400});
 const result=(await f.call(request)).campaign;
 assert.deepEqual(result.city.city.plan,plan);
 assert.equal(result.city.prestige,0);assert.equal(result.city.resources.gold,20);
 const changed=(await f.call({action:"verified-reset",revision:1,difficulty:"hard"})).campaign;
 assert.deepEqual(changed.city.city.plan,plan);assert.equal(changed.city.prestige,0);
});

test("valley ownership and gathering are decided by server combat and arrival",async()=>{
 const f=fixture();await f.start("alice","easy");
 let point=null;
 patchServer(f,row=>{
  row.city.buildings.rallyStation=1;row.city.troops.warrior=9000;row.city.resources.food=1_000_000;
  for(let y=77;y<88&&!point;y++)for(let x=77;x<88&&!point;x++){
    const q=territoryTile(x,y,{region:1},{now:f.now()});
    if(q?.resource&&!npcCityAt(row.ai,{region:1,x,y})&&(x!==82||y!==82))point={x,y};
  }
 });
 assert.ok(point);
 await assert.rejects(f.cmd(1,441,"valleyGather",{...point,troops:{warrior:30}}),{status:409});
 const sent=(await f.cmd(1,442,"valleyAttack",{...point,hero:"",troops:{warrior:8000}})).campaign;
 assert.equal(sent.world.protected,false);assert.equal(Object.keys(sent.territory.holdings).length,0);
 const march=sent.world.rivalMarch;
 f.move(march.arrivesAt-f.now()+march.travelMs);
 const arrived=(await f.load()).campaign;
 assert.equal(Object.values(arrived.territory.holdings)[0].owner,1);
 const gather=(await f.cmd(sent.revision,443,"valleyGather",{...point,troops:{warrior:30}})).campaign;
 assert.equal(gather.city.expeditions.march.kind,"resource");
});

test("daily Prestige only comes from completed server work, once per local calendar day",async()=>{
 const f=fixture(), midnight=Date.parse("2023-11-15T06:00:00Z");
 f.move(midnight-f.now()-120000);
 const started=(await f.call({action:"verified-start",difficulty:"easy",timeZone:"America/Chicago"})).campaign;
 assert.equal(started.daily.day,"2023-11-14");
 await assert.rejects(f.cmd(1,454,"dailyClaim",{id:"build"}),{status:409});
 const house=(await f.cmd(1,455,"build",{plot:20,id:"house"})).campaign;
 f.move(house.city.construction.finishesAt-f.now()+1000);
 const earned=(await f.load()).campaign;assert.equal(earned.daily.counts.build,1);
 const claimed=(await f.cmd(house.revision,456,"dailyClaim",{id:"build"})).campaign;
 assert.equal(claimed.totals.prestige,earned.totals.prestige+10);
 await assert.rejects(f.cmd(claimed.revision,457,"dailyClaim",{id:"build"}),{status:409});
 f.move(midnight-f.now());
 const fresh=(await f.load()).campaign;assert.equal(fresh.daily.day,"2023-11-15");
 assert.deepEqual(fresh.daily.claims,[]);assert.equal(fresh.daily.counts.build,0);
 await assert.rejects(f.cmd(fresh.revision,458,"dailyClaim",{id:"build"}),{status:409});
});

test("normal map scout orders are bound to the server’s selected NPC city",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,row=>{row.city.buildings.rallyStation=1;row.city.troops.scout=100;row.city.resources.food=90000;});
 const before=(await f.load()).campaign, target=before.world.npcSites[0];
 assert.ok(target&&Number.isFinite(target.prestige));assert.ok(!Object.hasOwn(target,"troops"));
 const args={x:target.x,y:target.y,kind:"scout",hero:"",troops:{scout:20}};
 await assert.rejects(f.cmd(1,471,"rivalTile",{...args,kind:"scout",hero:"reed"}),{status:409});
 await assert.rejects(f.cmd(1,472,"rivalTile",{...args,x:82,y:82}),{status:409});
 const march=(await f.cmd(1,473,"rivalTile",args)).campaign.world.rivalMarch;
 assert.equal(march.siteId,target.id);assert.equal(march.route.toX,target.x);assert.equal(march.route.toY,target.y);
 f.move(march.arrivesAt-f.now());
 const after=(await f.load()).campaign;
 assert.equal(after.world.protected,true);
 const scoutReport=after.world.reports.find(row=>row.type==="scoutAttack");
 assert.deepEqual(scoutReport?.attackerLocation,{x:march.route.fromX,y:march.route.fromY,region:1});
 assert.deepEqual(scoutReport?.defenderLocation,{x:target.x,y:target.y,region:1});
});

test("walls require a real Level 2 Quarry and Level 1 Workshop; Level 10 consumes one script",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,row=>{
   Object.assign(row.city.resources,{food:10_000_000,wood:10_000_000,stone:10_000_000,iron:10_000_000});
   row.city.buildings.quarry=2;
 });
 const wall={plot:CITY_WALL_INDEX,id:"walls"};
 await assert.rejects(f.cmd(1,480,"build",wall),{status:409});
 patchServer(f,row=>{row.city.fieldLevels.quarry={0:2};});
 await assert.rejects(f.cmd(1,481,"build",wall),{status:409});
 patchServer(f,row=>{row.city.buildings.workshop=1;});
 const placed=(await f.cmd(1,482,"build",wall)).campaign;
 assert.equal(placed.city.construction.id,"walls");assert.equal(placed.builderScripts,0);
 patchServer(f,row=>{row.city.construction=null;row.city.city.levels.walls=9;});
 await assert.rejects(f.cmd(2,483,"build",wall),{status:409});
 patchServer(f,row=>{row.empire.builderScripts=1;});
 const accepted=(await f.cmd(2,484,"build",wall)).campaign;
 assert.equal(accepted.city.construction.id,"walls");assert.equal(accepted.builderScripts,0);
 assert.equal((await f.cmd(2,484,"build",wall)).campaign.builderScripts,0);
});

test("verified split training still requires every advanced troop technology",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,row=>{
  row.city.city.barracks=[9,9];row.city.city.base.barracks=2;row.city.buildings.school=10;row.city.city.base.school=1;
  row.city.population=100;row.city.buildings.house=1;row.city.city.base.house=1;
  row.city.city.lots[3]={id:"house",level:2};
  Object.assign(row.city.resources,{food:100_000,wood:100_000,iron:100_000});
  Object.assign(row.city.techLevels,{archery:6,metalCasting:4});
 });
 const args={id:"ballista",qty:2,slot:"split"};
 await assert.rejects(f.cmd(1,490,"train",args),{status:409});
 patchServer(f,row=>{row.city.techLevels.metalCasting=5;});
 const trained=(await f.cmd(1,491,"train",args)).campaign;
 assert.deepEqual(Object.values(trained.city.training).map(job=>[job.id,job.count]),[["ballista",1],["ballista",1]]);
});

test("the daily wheel chooses and grants a server-owned prize exactly once",async()=>{
 const f=fixture();await f.start("alice","easy");
 const before=(await f.load()).campaign;assert.equal(before.prizeWheel.free,true);
 await assert.rejects(f.cmd(1,499,"wheelSpin",{prize:"builders-script"}),{status:400});
 const first=(await f.cmd(1,500,"wheelSpin")).campaign;
 assert.equal(first.prizeWheel.free,false);assert.equal(first.prizeWheel.sequence,1);assert.ok(first.prizeWheel.last.prize);
 const retry=(await f.cmd(1,500,"wheelSpin")).campaign;
 assert.deepEqual(retry.prizeWheel,first.prizeWheel);assert.deepEqual(retry.shopStock,first.shopStock);
 if(first.shopStock.soloItems.wheelTicket){
   const extra=(await f.cmd(first.revision,501,"wheelSpin")).campaign;
   assert.equal(extra.prizeWheel.last.ticket,"paid");assert.equal(extra.prizeWheel.sequence,2);
 }else await assert.rejects(f.cmd(first.revision,501,"wheelSpin"),{status:409});
});

test("verified item grants require an account-owned receipt for that campaign and grant once",async()=>{
 const f=fixture(), initial=await f.start("alice","easy");
 const receiptId=id(610), args={id:receiptId}, path="users/alice/civilisationShopReceipts/"+receiptId;
 await assert.rejects(f.cmd(1,611,"inventoryUse",{id:"builderScript",selection:""}),{status:409});
 await assert.rejects(f.cmd(1,612,"grantReceipt",args),{status:409});
 const receipt={updateTime:"fixture-receipt",fields:{action:{stringValue:"buy-portable"},server:{stringValue:"solo"},
   item:{stringValue:"builderScript"},quantity:{integerValue:"1"},campaignId:{stringValue:initial.campaign.campaignId},
   contents:{mapValue:{fields:{builderScripts:{integerValue:"1"}}}}}};
 f.docs.set(path,receipt);
 const granted=(await f.cmd(1,613,"grantReceipt",args)).campaign;
 assert.equal(granted.builderScripts,1);
 assert.equal((await f.cmd(granted.revision,614,"grantReceipt",args)).campaign.builderScripts,1);
 const latest=(await f.load()).campaign;
 const reset=(await f.call({action:"verified-reset",difficulty:"easy",revision:latest.revision})).campaign;
 assert.notEqual(reset.campaignId,initial.campaign.campaignId);
 await assert.rejects(f.cmd(reset.revision,615,"grantReceipt",args),{status:409});
 assert.equal((await f.load()).campaign.builderScripts,0);
});

test("verified demolition cannot spend an item on a stale building or remove a plot without Dynamite",async()=>{
 const f=fixture();await f.start("alice","easy");
 const built=(await f.cmd(1,630,"build",{id:"house",plot:20})).campaign;
 f.move(built.city.construction.finishesAt-f.now()+1000);
 const args={id:"house",index:20,field:false,destroy:true,level:1};
 await assert.rejects(f.cmd(built.revision,631,"teardown",args),{status:409});
 patchServer(f,row=>{row.shopStock={dynamite:1};});
 await assert.rejects(f.cmd(built.revision,632,"teardown",{...args,level:2}),{status:409});
 assert.equal((await f.load()).campaign.shopStock.dynamite,1);
 const destroyed=(await f.cmd(built.revision,633,"teardown",args)).campaign;
 assert.equal(destroyed.shopStock.dynamite,0);assert.equal(destroyed.city.buildings.house,0);
 assert.equal((await f.cmd(built.revision,633,"teardown",args)).campaign.shopStock.dynamite,0);
});

test("verified Ancient Capital capture requires an open slot and sets victory without trusting a browser flag",async()=>{
 const f=fixture();await f.start("alice","easy");
 const site=ANCIENT_CAPITAL, template=ancientDefense(site,null,f.now());
 patchServer(f,row=>{
  row.city.buildings.rallyStation=1;row.city.troops.warrior=1000;row.city.resources.food=1000000;row.empire.cityCapacity=2;
  row.ancients={[site.id]:{loyalty:0,unclaimed:true,wallHp:0,troops:Object.fromEntries(Object.keys(template.troops).map(id=>[id,0])),
   forts:Object.fromEntries(Object.keys(template.forts).map(id=>[id,0])),updatedAt:f.now()}};
 });
 const args={x:site.x,y:site.y,hero:"",troops:{warrior:100}};
 await assert.rejects(f.cmd(1,640,"ancientAttack",{...args,victory:true}),{status:400});
 const launched=(await f.cmd(1,641,"ancientAttack",args)).campaign;
 assert.equal(launched.victory,null);assert.equal(launched.world.rivalMarch.kind,"ancient");
 f.move(launched.world.rivalMarch.arrivesAt-f.now()+1);
 const won=(await f.load()).campaign;
 assert.ok(won.victory);assert.equal(won.expansion.cities[1].ancient,site.id);
});

test("verified teleport debits an owned item only after validating the destination and persists the city",async()=>{
 const f=fixture();await f.start("alice","peaceful");
 patchServer(f,r=>{r.shopStock.soloItems.advancedTp=1;});
 const before=(await f.load()).campaign, at=before.expansion.cities[0];
 assert.equal(before.shopStock.soloItems.advancedTp,1);
 await assert.rejects(f.cmd(before.revision,601,"inventoryUse",{id:"advancedTp",selection:"82, 82"}),{status:409});
 assert.equal((await f.load()).campaign.shopStock.soloItems.advancedTp,1);
 const roster=[at,...before.world.npcSites.map(row=>({...row,kind:"rival-city",region:1}))];
 let site;
 for(let x=95;x<130&&!site;x++)site=settlementSite({roster,place:at,target:{x,y:90}});
 assert.ok(site);
 const args={id:"advancedTp",selection:site.worldX+", "+site.worldY};
 const moved=(await f.cmd(before.revision,602,"inventoryUse",args)).campaign;
 assert.equal(moved.expansion.active,1);
 assert.equal(moved.expansion.cities[0].worldX,site.worldX);
 assert.equal(moved.expansion.cities[0].worldY,site.worldY);
 assert.equal(moved.shopStock.soloItems.advancedTp,undefined);
 assert.equal((await f.cmd(before.revision,602,"inventoryUse",args)).campaign.expansion.cities[0].worldX,site.worldX);
 assert.equal((await f.load()).campaign.expansion.cities[0].worldY,site.worldY);
 assert.deepEqual(moved.city.city.plan,before.city.city.plan);
});

test("publishing counts a timed build finished by server time without a follow-up action",async()=>{
 const f=fixture();await f.start("alice","easy");
 const order=(await f.cmd(1,620,"build",{plot:20,id:"house"})).campaign;
 const params={action:"verified-rank-publish",alias:"Alice Axolotl"};
 await assert.rejects(f.rank(params),{status:409});
 f.move(order.city.construction.finishesAt-f.now()+10);
 const fresh=(await f.load()).campaign;
 const posted=await f.rank(params);
 assert.equal(posted.prestige,fresh.totals.prestige);
 assert.equal(posted.difficulty,"easy");
 assert.equal((await f.load()).campaign.revision,order.revision);
});

test("abandoning a founded city frees the slot and restores a Barbarian marker without breaking truce",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,r=>{
  r.empire.medals.cross=2;r.city.prestige=150;r.city.troops.worker=260;r.city.troops.scout=50;r.city.buildings.rallyStation=1;
  Object.assign(r.city.resources,{wood:20000,stone:20000,food:20000,iron:20000,gold:20000});
 });
 const unlocked=(await f.cmd(1,650,"unlockCity")).campaign;
 const sites=[];
 for(let y=83;y<90;y++)for(let x=83;x<90;x++)if(settlementSite({roster:[CAPITAL],place:CAPITAL,target:{x,y}}))sites.push({x,y});
 const site=sites[0];
 const outbound=(await f.cmd(unlocked.revision,651,"foundCity",site)).campaign;
 f.move(outbound.expansion.settlement.arrivesAt-f.now()+10);
 const settled=(await f.load()).campaign, uid=settled.expansion.cities[1].uid;
 const selected=(await f.cmd(settled.revision,652,"selectCity",{id:uid})).campaign;
 assert.ok(selected.abandonLevel>0);
 await assert.rejects(f.cmd(selected.revision,653,"abandonCity",{id:1}),{status:409});
 const abandoned=(await f.cmd(selected.revision,654,"abandonCity",{id:uid})).campaign;
 assert.equal(abandoned.expansion.cities.length,1);
 assert.equal(abandoned.expansion.unlock.open,1);
 const marker=abandoned.abandoned.find(row=>row.x===site.x&&row.y===site.y);
 assert.equal(marker.relation,"barbarian");
 const sent=(await f.cmd(abandoned.revision,655,"abandonedMarch",{...site,kind:"scout",hero:"",troops:{scout:20}})).campaign;
 assert.equal(sent.world.protected,true);
 assert.equal(sent.world.rivalMarch.kind,"scoutAbandoned");
 f.move(sent.world.rivalMarch.arrivesAt-f.now()+1);
 const returned=(await f.load()).campaign;
 assert.ok(returned.world.reports.some(report=>report.type==="scoutAttack"));
 assert.equal(returned.world.protected,true);
});

test("older Firebase cities publish to their own difficulty with saved provenance, without touching city data",async()=>{
 const f=fixture(), header="users/alice/civilisationSoloBackups/continue", part=header+"/parts/00";
 const snapshot={id:"saved-city-test",savedAt:START,difficulty:"easy",capital:{prestige:1145,buildings:{townHall:4}},empire:{},ai:createSoloAi("easy",START)};
 const input={action:"saved-rank-publish",alias:"Alice Axolotl"};
 f.docs.set(header,{updateTime:"head",fields:{format:{stringValue:"axolotl-solo-cloud-1"},campaignId:{stringValue:snapshot.id},revision:{integerValue:"3"},parts:{integerValue:"1"}}});
 f.docs.set(part,{updateTime:"part",fields:{text:{stringValue:encodeSoloFile(snapshot)},revision:{integerValue:"2"}}});
 await assert.rejects(f.rank(input),{status:409});
 f.docs.get(part).fields.revision.integerValue="3";
 const before=structuredClone(f.docs.get(part));
 await assert.rejects(f.rank({...input,prestige:9000}),{status:400});
 await assert.rejects(f.rank({...input,difficulty:"hard"}),{status:400});
 await assert.rejects(f.rank(input,"bob"),{status:409});
 await assert.rejects(f.rank({action:"verified-rank-publish",alias:"Alice Axolotl"}),{status:409});
 const posted=await f.rank(input);
 assert.deepEqual(posted,{published:true,prestige:1145,difficulty:"easy",source:"saved"});
 const ranks=(await f.rank({action:"verified-rank-list",difficulty:"easy"},"bob")).entries;
 assert.deepEqual(ranks,[{alias:"Alice Axolotl",prestige:1145,source:"saved",mine:false,rank:1}]);
 assert.deepEqual((await f.rank({action:"verified-rank-list",difficulty:"hard"})).entries,[]);
 assert.deepEqual(f.docs.get(part),before);
 assert.equal(f.docs.has("civilisationVerified/alice"),false);
});

test("fresh Easy rivals keep pace with a slow city through Academy, Barracks and its first Warrior",async t=>{
 const f=fixture();await f.start("alice","easy");
 let next=2000;
 const read=async()=>(await f.load()).campaign;
 async function act(command,args){
   const before=await read();
   return (await f.cmd(before.revision,next++,command,args)).campaign;
 }
 async function finish(kind,args){
   const ordered=await act(kind,args);
   const ends=ordered.city.construction?.finishesAt??ordered.city.research?.finishesAt??Object.values(ordered.city.training)[0]?.finishesAt;
   assert.ok(ends>f.now(),kind);
   f.move(ends-f.now()+35*60_000); // A leisurely player returns 35 minutes after each order.
 }
 const claim=id=>act("claim",{id});
 const open=async id=>{
   const before=await read();
   const {cityBuildQuote}=await import("../../../script/axolotl-civilisation-core.mjs");
   const {restoreCivilisation}=await import("../../../script/axolotl-civilisation-core.mjs");
   const state=restoreCivilisation(before.city,before.gameNow,{upgradeAcademy:true,soloLoyalty:true,sharedResearch:true,classicHousing:true,classicResources:true});
   const pos=Array.from({length:49},(_,i)=>i+1).find(i=>cityBuildQuote(state,i,id)?.allowed);
   assert.ok(pos,id+" has an affordable open plot");
   return pos;
 };
 await finish("build",{plot:await open("house"),id:"house"});await claim("first-home");
 await finish("field",{id:"farm",index:null});await claim("first-farm");
 f.move(61000);await claim("first-resident");
 for(const [id,reward] of [["woodcutter","first-wood"],["quarry","first-stone"],["ironMine","first-iron"]]){
   await finish("field",{id,index:null});await claim(reward);
 }
 await finish("build",{plot:await open("storehouse"),id:"storehouse"});await claim("first-storage");
 await finish("build",{plot:0,id:"townHall"});await claim("first-hall-upgrade");
 const atHall=await read();
 const advanced=atHall.world.rivals.filter(r=>r.tier>=2).length;
 assert.equal(atHall.city.buildings.townHall,2);
 assert.ok(advanced>=36,"at least half the rivals should reach level 2 by this slow player's Town Hall 2");
 assert.ok(atHall.world.protected);
 assert.equal(atHall.world.incoming.length,0);
 t.diagnostic(advanced+" of "+atHall.world.rivals.length+" rivals reached level 2 when the player finished Town Hall 2");
 await finish("build",{plot:await open("school"),id:"school"});await claim("first-academy");
 await finish("research",{id:"agriculture"});await claim("first-research");
 await finish("build",{plot:await open("rallyStation"),id:"rallyStation"});await claim("first-rally");
 await finish("build",{plot:await open("barracks"),id:"barracks"});await claim("first-barracks");
 await act("production",{resource:"food",rate:0});
 await act("production",{resource:"wood",rate:0});
 await act("production",{resource:"stone",rate:0});
 await act("production",{resource:"iron",rate:0});
 await finish("train",{id:"warrior",qty:1,slot:"split"});await claim("first-training");
 const final=await read();
 assert.equal(final.city.troops.warrior,1);
 assert.ok(final.world.rivals.every(r=>r.tier>=4));
 t.diagnostic("Final NPC tiers: "+Math.min(...final.world.rivals.map(r=>r.tier))+"–"+Math.max(...final.world.rivals.map(r=>r.tier)));
 assert.ok(final.world.protected);
 assert.equal(final.world.incoming.length,0);
});

test("leaderboard list allowlists public score fields from legacy rows",async()=>{
 const f=fixture();
 const legacy={uid:"alice",alias:"Old River",prestige:300,townHall:4,troops:10,embassyLevel:2,x:123,y:234,source:"saved"};
 const modern={uid:"bob",alias:"New River",prestige:500};
 const key="civilisationVerifiedPrestige/solo-board-easy";
 const original=JSON.stringify([legacy,modern]);
 f.docs.set(key,{updateTime:"previous",fields:{payload:{stringValue:original}}});
 const result=await f.rank({action:"verified-rank-list",difficulty:"easy"},"bob");
 assert.deepEqual(result.entries,[
   {alias:"New River",prestige:500,mine:true,rank:1},
   {alias:"Old River",prestige:300,source:"saved",mine:false,rank:2},
 ]);
 assert.equal(f.docs.get(key).fields.payload.stringValue,original,"reading does not rewrite existing scores");
});

test("auto dungeon requires Town Hall 5, advances on the game clock, and uses private exact server marches",async()=>{
 const f=fixture();await f.start("alice","easy");
 const args={level:1,troops:{warrior:100}};
 await assert.rejects(f.cmd(1,981,"autoDungeonStart",args),{status:409});
 patchServer(f,row=>{
  row.city.buildings.townHall=5;row.city.buildings.rallyStation=1;
  row.city.troops.warrior=120;row.city.resources.food=50_000;
 });
 await assert.rejects(f.cmd(1,982,"autoDungeonStart",{...args,level:2}),{status:409});
 await assert.rejects(f.cmd(1,983,"autoDungeonStart",{...args,troops:{warrior:10001}}),{status:409});
 let result=(await f.cmd(1,984,"autoDungeonStart",args)).campaign;
 assert.deepEqual(result.autoDungeon,{...args,nextAt:START+300_000,status:"active",origin:1});
 assert.equal((await f.load("bob")).campaign,null);
 f.move(299_999);
 assert.equal((await f.load()).campaign.city.expeditions.march,null);
 result=(await f.cmd(result.revision,985,"pause")).campaign;
 f.move(1_000_000);
 assert.equal((await f.load()).campaign.city.expeditions.march,null);
 result=(await f.cmd(result.revision,986,"resume")).campaign;
 f.move(1);
 result=(await f.load()).campaign;
 const march=result.city.expeditions.march;
 assert.deepEqual(march.troops,args.troops);
 assert.equal(march.arrivesAt,START+360_000);
 assert.equal(result.city.troops.warrior,20);
 assert.ok(result.city.resources.food<50_000);
 assert.deepEqual((await f.load()).campaign.city.expeditions.march,march);
 f.move(300_000);
 result=(await f.load()).campaign;
 assert.equal(result.autoDungeon.status,"waiting");
 assert.equal(result.autoDungeon.reason,"restocking");
 assert.equal(result.city.expeditions.march,null);
 patchServer(f,row=>row.city.troops.warrior=10);
 f.move(300_000);
 result=(await f.load()).campaign;
 assert.equal(result.autoDungeon.status,"stopped");
 assert.equal(result.autoDungeon.reason,"troops");
 assert.equal(result.city.expeditions.march,null);
 assert.equal((await f.cmd(result.revision,987,"autoDungeonStop")).campaign.autoDungeon,null);
});

test("auto dungeon waits for a manually dispatched army before diagnosing missing troops",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,row=>{
  row.city.buildings.townHall=5;row.city.buildings.rallyStation=1;
  row.city.troops.warrior=120;row.city.resources.food=50_000;
 });
 await f.cmd(1,988,"autoDungeonStart",{level:1,troops:{warrior:100}});
 f.move(280_000);
 await f.cmd(2,989,"dungeon",{level:1,troops:{warrior:100}});
 f.move(20_000);
 const result=(await f.load()).campaign;
 assert.deepEqual(result.city.expeditions.march.troops,{warrior:100});
 assert.equal(result.autoDungeon.status,"waiting");
 assert.equal(result.autoDungeon.reason,"march");
});

const infinityPath="users/alice/civilisationInfinity/weekly";
test("Infinity commander is exclusive across marches, persists, fights, earns XP, and releases on return or recall",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,r=>{const c=r.city;c.buildings.rallyStation=1;c.city.base.rallyStation=1;c.buildings.tavern=1;c.city.base.tavern=1;c.city.levels.feastingHall=2;c.troops.warrior=200;c.resources.food=50_000;c.resources.gold=5000;});
 let c=(await f.load()).campaign;const hero=c.heroRoster.candidates[0].id;
 c=(await f.cmd(c.revision,900,"hire-hero",{id:hero})).campaign;
 const before=c.city.heroes[hero].xp;
 c=(await f.cmd(c.revision,901,"assign-hero",{id:hero,role:"mayor"})).campaign;
 await assert.rejects(f.cmd(c.revision,902,"infinitySend",{troops:{warrior:20},hero}),{status:409});
 c=(await f.cmd(c.revision,903,"assign-hero",{id:hero,role:"idle"})).campaign;
 c=(await f.cmd(c.revision,904,"infinitySend",{troops:{warrior:20},hero})).campaign;
 assert.equal(c.infinity.waves[0].hero,hero);assert.equal(c.infinity.waves[0].arrivesAt-f.now(),60000);assert.equal(c.heroRoster.heroes.find(h=>h.id===hero).away,true);
 assert.equal((await f.load()).campaign.infinity.waves[0].hero,hero);
 await assert.rejects(f.cmd(c.revision,905,"infinitySend",{troops:{warrior:20},hero}),{status:409});
 await assert.rejects(f.cmd(c.revision,906,"dungeon",{level:1,troops:{warrior:20},hero}),{status:409});
 await assert.rejects(f.cmd(c.revision,907,"assign-hero",{id:hero,role:"mayor"}),{status:409});
 f.move(60000);c=(await f.load()).campaign;
 assert.equal(c.infinity.floor,2);assert.equal(c.infinity.lastResult.hero,hero);assert.ok(c.infinity.lastResult.heroXp>0);assert.ok(c.city.heroes[hero].xp>before);
 assert.ok(c.infinity.reports[0].facts.some(v=>v.label==="Commander"&&v.value.includes("XP")));
 assert.equal(c.heroRoster.heroes.find(h=>h.id===hero).away,true);assert.equal(c.infinity.waves[0].returnsAt-f.now(),60000);
 f.move(60000);c=(await f.load()).campaign;assert.equal(c.heroRoster.heroes.find(h=>h.id===hero).away,false);
 c=(await f.cmd(c.revision,908,"dungeon",{level:1,troops:{warrior:30},hero})).campaign;
 await assert.rejects(f.cmd(c.revision,909,"infinitySend",{troops:{warrior:20},hero}),{status:409});
 const march=c.city.expeditions.march;assert.equal(march.hero,hero);assert.equal(march.arrivesAt-f.now(),60000);
 f.move(10000);c=(await f.cmd(c.revision,910,"recall",{})).campaign;assert.equal(c.heroRoster.heroes.find(h=>h.id===hero).away,true);
 f.move(10000);c=(await f.load()).campaign;assert.equal(c.heroRoster.heroes.find(h=>h.id===hero).away,false);
 c=(await f.cmd(c.revision,911,"infinitySend",{troops:{warrior:20},hero})).campaign;
 f.move(5000);c=(await f.cmd(c.revision,912,"infinityRecall",{id:c.infinity.waves[0].id})).campaign;
 assert.equal(c.heroRoster.heroes.find(h=>h.id===hero).away,true);
 f.move(5000);c=(await f.load()).campaign;assert.equal(c.heroRoster.heroes.find(h=>h.id===hero).away,false);
});

test("Infinity persists multiple outbound waves and partial damage, and never awards a floor twice",async()=>{
 const f=fixture();await f.start("alice","easy");
 patchServer(f,r=>{r.city.buildings.rallyStation=1;r.city.troops.warrior=70;r.city.resources.food=3000;});
 let c=(await f.load()).campaign;
 assert.deepEqual(c.infinity.defenders,{warrior:2});
 assert.equal(c.infinity.floor,1);
 await assert.rejects(f.cmd(c.revision,300,"infinitySend",{troops:{warrior:100}}),{status:409});
 c=(await f.cmd(c.revision,301,"infinitySend",{troops:{warrior:1}})).campaign;
 assert.equal(c.infinity.waves[0].arrivesAt-f.now(),60000);
 assert.equal((await f.cmd(c.revision-1,301,"infinitySend",{troops:{warrior:1}})).campaign.infinity.waves.length,1);
 f.move(60000);
 c=(await f.load()).campaign;
 assert.equal(c.infinity.floor,1);
 assert.ok(c.infinity.defenderWounds.warrior>0);
 assert.equal(c.infinity.reports.length,1);
 const firstReport=c.infinity.reports[0];
 assert.equal(firstReport.type,"attack");
 assert.equal(firstReport.at,f.now());
 assert.ok(firstReport.facts.find(fact=>fact.label==="Damage carried over"));
 assert.deepEqual((await f.load()).campaign.infinity.reports,[firstReport]);
 assert.ok(f.docs.has(infinityPath));
 c=(await f.cmd(c.revision,302,"infinitySend",{troops:{warrior:20}})).campaign;
 c=(await f.cmd(c.revision,303,"infinitySend",{troops:{warrior:20}})).campaign;
 assert.equal(c.infinity.waves.filter(w=>!w.returnsAt).length,2);
 await assert.rejects(f.call({action:"verified-reset",revision:c.revision,difficulty:"easy"}),{status:409});
 f.move(60000);
 c=(await f.load()).campaign;
 assert.equal(c.infinity.floor,2);
 assert.equal(c.infinity.lastResult.level,1);
 assert.equal(c.infinity.lastResult.cleared,true);
 assert.deepEqual(c.infinity.reports.map(r=>r.id),["infinity-wave:1","infinity-wave:2"]);
 assert.ok(c.infinity.reports[1].facts.some(fact=>fact.label==="Floor loot crate"));
 assert.equal(c.infinity.waves.filter(w=>w.returnsAt).length,2);
 assert.equal(c.infinity.crates.filter(row=>row.id==="loot").length,1);
 assert.equal(c.world.protected,true);
 const before=c.city.resources.wood;
 c=(await f.cmd(c.revision,304,"infinityOpen",{id:"loot"})).campaign;
 assert.ok(c.city.resources.wood>before);
 assert.ok(!c.infinity.crates.some(row=>row.id==="loot"));
 await assert.rejects(f.cmd(c.revision,305,"infinityOpen",{id:"loot"}),{status:409});
 f.move(60000);
 c=(await f.load()).campaign;
 assert.equal(c.infinity.waves.length,0);
 const switched=(await f.call({action:"verified-reset",revision:c.revision,difficulty:"easy"})).campaign;
 assert.equal(switched.infinity.floor,2,"new campaign cannot repeat weekly loot");
 await f.start("bob","easy");
 assert.equal((await f.load("bob")).campaign.infinity.floor,1);
 f.move(switched.infinity.resetAt-f.now()+1000);
 let ended=(await f.load()).campaign;
 for(let i=0;i<20&&ended.catchingUp;i++)ended=(await f.load()).campaign;
 assert.equal(ended.infinity.floor,1);
 assert.deepEqual(ended.infinity.defenders,{warrior:2});
 assert.equal(ended.infinity.reports.length,0,"the report inbox does not mix separate campaigns");
 assert.equal(JSON.parse(f.docs.get(infinityPath).fields.payload.stringValue).reports.length,2,"weekly reset preserves combat reports from the earlier campaign");
});
test("a floor-15 Infinity coin reward credits the wallet once, atomically and survives campaign replacement",async()=>{
 const f=fixture();let c=(await f.start("alice","easy")).campaign;
 patchServer(f,r=>{r.city.buildings.rallyStation=1;r.city.troops.warrior=50;r.city.resources.food=3000;});
 c=(await f.cmd(c.revision,310,"infinitySend",{troops:{warrior:1}})).campaign;
 const wave=c.infinity.waves[0].id;
 c=(await f.cmd(c.revision,311,"infinityRecall",{id:wave})).campaign;
 f.move(1000);c=(await f.load()).campaign;
 assert.equal(c.infinity.waves.length,0);
 assert.equal(c.infinity.lastResult,null);
 assert.equal(c.infinity.reports.length,0);
 let doc=f.docs.get(infinityPath),raw=JSON.parse(doc.fields.payload.stringValue);
 raw.floor=15;raw.defenders={warrior:2};doc.fields.payload.stringValue=JSON.stringify(raw);
 c=(await f.cmd(c.revision,312,"infinitySend",{troops:{warrior:20}})).campaign;
 f.move(60000);
 c=(await f.load()).campaign;
 assert.equal(c.infinity.floor,16);
 assert.equal(c.infinity.crates.find(row=>row.id==="coins").quantity,1);
 assert.ok(!f.docs.has("users/alice/wallets/starCoins"));
 const revision=c.revision;f.setConflict(1);
 c=(await f.cmd(revision,313,"infinityOpen",{id:"coins"})).campaign;
 await f.cmd(revision,313,"infinityOpen",{id:"coins"});
 assert.equal(f.docs.get("users/alice/wallets/starCoins").fields.balance.integerValue,"25");
 assert.ok(f.docs.has("users/alice/civilisationInfinityCredits/"+id(313)));
 assert.ok(!c.infinity.crates.some(row=>row.id==="coins"));
 await assert.rejects(f.cmd(c.revision,314,"infinityOpen",{id:"coins"}),{status:409});
 f.move(60000);c=(await f.load()).campaign;
 const switched=(await f.call({action:"verified-reset",revision:c.revision,difficulty:"normal"})).campaign;
 assert.equal(switched.infinity.floor,16);
 assert.ok(!switched.infinity.crates.some(row=>row.id==="coins"));
});

test("moving an earlier Firebase city preserves its roster, provenance, original backup and existing server city",async()=>{
 const f=fixture(), {freshCampaign}=await import("../../../script/axolotl-civilisation-solo-campaign.mjs");
 const snapshot=freshCampaign("easy",START);
 snapshot.capital.prestige=1145;snapshot.capital.troops.warrior=47;
 snapshot.capital.resources.gold=824;snapshot.capital.buildings.rallyStation=1;snapshot.capital.city.base.rallyStation=1;
 snapshot.empire.medals={cross:3};snapshot.empire.builderScripts=2;
 const legacy="users/alice/civilisationSoloBackups/continue";
 const put=(path,fields)=>f.docs.set(path,{fields,updateTime:path});
 put(legacy,{format:{stringValue:"axolotl-solo-cloud-1"},campaignId:{stringValue:snapshot.id},revision:{integerValue:"3"},parts:{integerValue:"1"}});
 put(legacy+"/parts/00",{text:{stringValue:encodeSoloFile(snapshot)},revision:{integerValue:"3"}});
 const old=structuredClone(f.docs.get(legacy+"/parts/00"));
 const fresh=(await f.start("alice","hard")).campaign;
 const input={action:"verified-migrate-saved",revision:fresh.revision,legacyRevision:3,timeZone:"America/Chicago"};
 await assert.rejects(f.call({...input,legacyRevision:2}),{status:409});
 await assert.rejects(f.call({...input,legacyCampaign:snapshot.id}),{status:400});
 await assert.rejects(f.call({...input,revision:0},"bob"),{status:409});
 f.setConflict(1);await assert.rejects(f.call(input),{status:409});
 assert.deepEqual(f.docs.get(legacy+"/parts/00"),old);
 assert.equal((await f.load()).campaign.difficulty,"hard");
 const converted=(await f.call(input)).campaign;
 assert.ok(converted.migratedSavedCity);
 assert.equal(converted.difficulty,"easy");
 assert.equal(converted.city.prestige,1145);
 assert.equal(converted.city.troops.warrior,47);
 assert.equal(converted.city.resources.gold,824);
 assert.equal(converted.builderScripts,2);
 assert.deepEqual(converted.city.city.plan,snapshot.capital.city.plan);
 assert.equal(converted.infinity.floor,1);
 assert.deepEqual(f.docs.get(legacy+"/parts/00"),old);
 assert.equal((await f.call(input)).campaign.revision,converted.revision);
 const board=await f.rank({action:"verified-rank-publish",alias:"Alice Axolotl"});
 assert.equal(board.prestige,1145);
 assert.equal((await f.rank({action:"verified-rank-list",difficulty:"easy"})).entries[0].source,"saved");
 const order=(await f.cmd(converted.revision,810,"infinitySend",{troops:{warrior:20}})).campaign;
 f.move(120001);
 const home=(await f.load()).campaign;
 assert.ok(home.infinity.floor>=2);
 assert.equal(home.infinity.waves.length,0);
 assert.ok(order.infinity.waves.length);
 const {previous}=await f.call({action:"verified-migration-archive"});
 assert.equal(previous.difficulty,"hard");
 const returned=(await f.call({action:"verified-migration-restore",revision:home.revision,archiveRevision:previous.revision})).campaign;
 assert.equal(returned.difficulty,"hard");
 assert.equal((await f.call({action:"verified-migration-archive"})).previous.migratedSavedCity,true);
 await assert.rejects(f.call({...input,revision:returned.revision}),{status:409});
});
