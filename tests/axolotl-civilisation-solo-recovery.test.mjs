import test from "node:test";
import assert from "node:assert/strict";
import {SAVE_KEY} from "../script/axolotl-civilisation-saves.mjs";
import {CLASSIC_STARTER_STOCK,currentCampaign,describeSolo,findLegacySoloCopies,freshCampaign,repairFreshSoloPlan,savedSoloPlan,replaceCampaign,SOLO_CONTINUE,SOLO_PREVIOUS} from "../script/axolotl-civilisation-solo-campaign.mjs";
import {readSoloContinue} from "../script/axolotl-civilisation-solo-files.mjs";
const store=()=>{const bag=new Map();return {bag,getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,v)};};
test("detecting an existing account city is read-only and preserves the older layout despite cloud failure",async()=>{
 const s=store(),key=SAVE_KEY+":project:account";
 const active=freshCampaign("easy",1200), past=freshCampaign("normal",1100);
 past.capital.prestige=468;
 past.capital.city.plan={hall:10,roads:[0,1,2]};
 s.setItem(key+":fresh-solo",JSON.stringify(past.capital));
 s.setItem(key+":fresh-solo:empire",JSON.stringify({}));
 replaceCampaign(s,active);
 const unchanged=[...s.bag];
 const result=await findLegacySoloCopies(s,{key,loadCloud:async()=>{throw Error("offline");}});
 assert.equal(result.cloudError,true);
 assert.equal(result.list.length,1);
 assert.deepEqual(result.list[0].snapshot.capital.city.plan,past.capital.city.plan);
 assert.match(describeSolo(result.list[0].snapshot),/468 Prestige.*Saved layout/);
 assert.deepEqual([...s.bag],unchanged);
 assert.equal(currentCampaign(s).id,active.id);
 replaceCampaign(s,result.list[0].snapshot);
 assert.equal(readSoloContinue(s,SOLO_CONTINUE).capital.prestige,468);
 assert.equal(readSoloContinue(s,SOLO_PREVIOUS).id,active.id);
 assert.equal(JSON.parse(s.getItem(key+":fresh-solo")).prestige,468);
});
test("new games contain a placed Town Hall; discovering saves never creates a starter campaign",async()=>{
 const s=store(), result=await findLegacySoloCopies(s);
 assert.deepEqual(result,{list:[],cloudError:false});
 assert.equal(currentCampaign(s),null);
 assert.ok(Number.isInteger(freshCampaign("peaceful",1000).capital.city.plan.hall));
 assert.equal(s.bag.size,0);
});
test("the launcher copies the exact saved plan, with fresh progress and no shared references",()=>{
 const s=store(), old=freshCampaign("easy",1100,{hall:8,roads:[0,4,12,13,17,20,21,27,28,35,42]});
 old.capital.prestige=777;old.capital.resources.wood=4500;
 replaceCampaign(s,old);
 const fresh=freshCampaign("hard",1200,savedSoloPlan(s));
 assert.deepEqual(fresh.capital.city.plan,old.capital.city.plan);
 assert.notEqual(fresh.capital.city.plan.roads,old.capital.city.plan.roads);
 assert.equal(fresh.capital.prestige,0);
 assert.deepEqual(fresh.capital.resources,CLASSIC_STARTER_STOCK);
 assert.equal(fresh.difficulty,"hard");
 assert.notEqual(fresh.id,old.id);
 assert.deepEqual(fresh.empire,{});
 assert.equal(currentCampaign(s).capital.prestige,777);
});
test("a starter that lost the custom plan recovers it from the earlier campaign",()=>{
 const s=store(), old=freshCampaign("easy",1100,{hall:8,roads:[0,4,12,13,17]});
 replaceCampaign(s,old);
 const starter=freshCampaign("normal",1200,{hall:2,roads:[0,1,7,8,14,15,16,17,18,19,20]});
 replaceCampaign(s,starter);
 const repaired=repairFreshSoloPlan(s,currentCampaign(s));
 assert.deepEqual(repaired.capital.city.plan,old.capital.city.plan);
 assert.deepEqual({...repaired.capital,city:null},{...starter.capital,city:null});
 assert.deepEqual(currentCampaign(s).capital.city.plan,starter.capital.city.plan);
 const latest=structuredClone(starter);
 latest.capital.city.lots[5]={id:"house",level:1};
 assert.equal(repairFreshSoloPlan(s,latest),latest);
 assert.deepEqual(savedSoloPlan(s),old.capital.city.plan);
});
test("an account's older local plan is reused without importing progress or touching another account",()=>{
 const s=store(), old=freshCampaign("normal",1100,{hall:9,roads:[0,1,13]});
 const name=SAVE_KEY+":account";
 s.setItem(name+":fresh-solo",JSON.stringify({state:old.capital}));
 assert.deepEqual(savedSoloPlan(s,{key:name}),old.capital.city.plan);
 assert.notDeepEqual(savedSoloPlan(s,{key:name+"-different"}),old.capital.city.plan);
});

test("the packaged plan matches the saved cross on all six hall tiles and eleven road tiles",()=>{
 const fresh=freshCampaign("normal",1200);
 assert.deepEqual(fresh.capital.city.plan,{hall:2,roads:[17,21,22,23,24,25,26,27,31,38,45]});
 const launch=freshCampaign("normal",1201,{hall:2,roads:[0,1,7,8,14,15,16,17,18,19,20]});
 const s=store();
 assert.deepEqual(repairFreshSoloPlan(s,launch).capital.city.plan,fresh.capital.city.plan);
 launch.capital.city.lots[22]={id:"house",level:3};
 assert.equal(repairFreshSoloPlan(s,launch),launch);
});
