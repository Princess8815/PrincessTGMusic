import test from "node:test";
import assert from "node:assert/strict";
import {
 normalizeSharedResearch,mergeSharedResearch,applySharedResearch,migrateSharedResearch,sharedResearchBlock
} from "../script/axolotl-civilisation-shared-research.mjs";
function city(levels={},research=null,resources={}){
 return {economyVersion:17,techLevels:{...levels},buildings:{},research,
  resources:{food:0,wood:0,stone:0,iron:0,gold:0,...resources}};
}
const snapshot=(capital,...cities)=>({capital,empire:{cities:cities.map((state,i)=>({id:i+2,state}))}});

test("shared research clamps active levels, keeps the highest learned tier, and excludes obsolete local tech",()=>{
 const levels=normalizeSharedResearch({agriculture:-4,forestry:90,archery:4,house:1,landManagement:5,musterGrounds:4,garrisonNetwork:2,garbage:9000});
 assert.equal(levels.agriculture,0);
 assert.equal(levels.forestry,10);
 assert.equal(levels.archery,4);
 for(const id of ["house","landManagement","musterGrounds","garrisonNetwork","garbage"])assert.equal(Object.hasOwn(levels,id),false);
 const merged=mergeSharedResearch(levels,[{archery:2,compass:8},{techLevels:{agriculture:3,archery:5,compass:6}}]);
 const local=city({house:1,garrisonNetwork:5,irrigation:1,custom:9});
 assert.equal(applySharedResearch(local,merged),true);
 assert.equal(local.techLevels.archery,5);
 assert.equal(local.techLevels.compass,8);
 assert.equal(local.techLevels.agriculture,3);
 assert.equal(local.techLevels.irrigation,0);
 assert.equal(local.techLevels.house,1);
 assert.equal(local.techLevels.garrisonNetwork,5);
 assert.equal(local.techLevels.custom,9);
 assert.equal(applySharedResearch(local,merged),false);
});

test("duplicate orders keep the earliest deadline, refund the actual paid quote, and preserve stock above cap",()=>{
 const capital=city({}, {id:"agriculture",finishesAt:3000,paidCosts:{food:2,wood:5,gold:5,stone:40}}, {wood:98,gold:99});
 const early=city({}, {id:"agriculture",finishesAt:2000});
 const separate=city({}, {id:"archery",finishesAt:1000});
 const campaign=snapshot(capital,early,separate);
 migrateSharedResearch(campaign);
 assert.equal(capital.research,null);
 assert.deepEqual(capital.resources,{food:2,wood:103,stone:0,iron:0,gold:104});
 assert.equal(capital.keptStock,true);
 assert.equal(early.research.targetLevel,1);
 assert.equal(separate.research.targetLevel,1);
 assert.equal(sharedResearchBlock("agriculture",[{cityName:"City 2",research:early.research}])?.cityName,"City 2");
 assert.equal(sharedResearchBlock("forestry",[early.research]),null);
 migrateSharedResearch(campaign);
 assert.equal(capital.resources.gold,104,"reload never refunds twice");
});

test("same technology at two tiers cancels the already-learned lower order and preserves the next tier",()=>{
 const capital=city({agriculture:0},{id:"agriculture",finishesAt:1000},{food:4,wood:4,gold:4});
 const next=city({agriculture:1},{id:"agriculture",finishesAt:2000});
 const campaign=snapshot(capital,next);
 const levels=migrateSharedResearch(campaign);
 assert.equal(levels.agriculture,1);
 assert.equal(capital.research,null);
 assert.equal(capital.resources.food,7);
 assert.equal(capital.resources.wood,9);
 assert.equal(capital.resources.gold,9);
 assert.equal(next.research.targetLevel,2);
 assert.equal(capital.techLevels.agriculture,1);
 assert.equal(next.techLevels.agriculture,1);
 assert.equal(campaign.sharedResearch,levels);
 assert.equal(migrateSharedResearch(campaign).agriculture,1);
 assert.equal(next.research.targetLevel,2);
});

test("legacy point-funded stale research refunds points instead of inventing material resources",()=>{
 const capital={...city({agriculture:0},{id:"agriculture",finishesAt:1000}),economyVersion:10,techPoints:100};
 const campaign=snapshot(capital,city({agriculture:1}));
 migrateSharedResearch(campaign);
 assert.equal(capital.research,null);
 assert.equal(capital.techPoints,200);
 assert.equal(capital.resources.gold,0);
});

test("Classic price transition refunds the right historic or original materials once",()=>{
 const older=city({}, {id:"agriculture",finishesAt:5000,paidCosts:{gold:5,wood:5,food:3}});
 const unmarked=city({}, {id:"agriculture",finishesAt:7000});
 const original=city({}, {id:"agriculture",finishesAt:6000,
   paidCosts:{gold:1000,food:500,iron:200},priceProfile:"classic-evony"});
 for(const state of [older,unmarked,original])Object.assign(state,{classicHousing:true,classicResources:true});
 const campaign=snapshot(city({agriculture:1}),older,original,unmarked);
 migrateSharedResearch(campaign);
 for(const state of [older,unmarked,original])assert.equal(state.research,null);
 assert.deepEqual(older.resources,{food:3,wood:5,stone:0,iron:0,gold:5});
 assert.deepEqual(unmarked.resources,older.resources);
 assert.deepEqual(original.resources,{food:500,wood:0,stone:0,iron:0,gold:1000});
 migrateSharedResearch(campaign);
 assert.equal(original.resources.gold,1000);
});
