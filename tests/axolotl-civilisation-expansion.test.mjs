import {addEmpireCity,restoreEmpire,citySlot} from "../script/axolotl-civilisation-empire.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import {SOLO_MAX_CITIES,soloCityCapacity,canOccupySoloSlot,soloExpansionQuote,unlockSoloCitySlot} from "../script/axolotl-civilisation-expansion.mjs";
const start=()=>({cities:[],medals:{cross:2,rose:6,nation:1000}});
const stats={townHall:5,prestige:50000};

test("a new Solo has one occupied slot; qualification alone spends nothing",()=>{
 const empire=start(),before=structuredClone(empire);
 assert.equal(soloCityCapacity(empire),1);
 assert.equal(canOccupySoloSlot(empire),false);
 const q=soloExpansionQuote(empire,{townHall:1,prestige:100});
 assert.equal(q.next,2);assert.deepEqual(q.goal,{prestige:100,medals:2,medalTier:"cross"});assert.ok(q.available);
 assert.deepEqual(empire,before);
});
test("manual unlock debits the exact medal tier atomically; Prestige and Hall are only thresholds",()=>{
 const empire=start();
 const first=unlockSoloCitySlot(empire,stats);
 assert.equal(first.ok,true);assert.equal(first.unlocked,2);assert.equal(empire.cityCapacity,2);
 assert.deepEqual(empire.medals,{cross:0,rose:6,nation:1000});
 const blocked=unlockSoloCitySlot(empire,{...stats,townHall:4});
 assert.equal(blocked.ok,false);assert.ok(blocked.requirements.includes("Town Hall 5 in any owned city"));assert.equal(empire.medals.rose,6);
 const third=unlockSoloCitySlot(empire,stats);
 assert.equal(third.ok,true);assert.equal(empire.cityCapacity,3);assert.equal(empire.medals.rose,0);
 assert.deepEqual(stats,{townHall:5,prestige:50000});
 assert.equal(empire.cities.length,0);
});

test("a paid slot survives save, is used by ownership without paying again, and reopens after city loss",()=>{
 const empire=start();
 unlockSoloCitySlot(empire,{townHall:1,prestige:100});
 const saved=JSON.parse(JSON.stringify(empire));
 assert.equal(canOccupySoloSlot(saved),true);
 saved.cities.push({id:2});
 assert.equal(canOccupySoloSlot(saved),false);assert.equal(saved.medals.cross,0);
 saved.cities.pop();
 assert.equal(canOccupySoloSlot(saved),true);assert.equal(saved.medals.cross,0);
});
test("legacy city counts migrate without medals; 12 is the maximum including the capital",()=>{
 const old={cities:Array.from({length:14},(_,id)=>({id:id+2})),medals:{nation:300}};
 const before=structuredClone(old);
 assert.equal(SOLO_MAX_CITIES,12);assert.equal(soloCityCapacity(old),12);
 assert.equal(canOccupySoloSlot(old),false);assert.equal(soloExpansionQuote(old,stats).owned,15);
 assert.equal(unlockSoloCitySlot(old,stats).ok,false);
 assert.deepEqual(old,before);
 const eleven={cityCapacity:11,cities:Array(10).fill({}),medals:{nation:200}};
 const slot=unlockSoloCitySlot(eleven,stats);
 assert.ok(slot.ok);assert.equal(slot.unlocked,12);assert.equal(eleven.medals.nation,68);
 assert.equal(canOccupySoloSlot(eleven),true);
 eleven.cities.push({});
 assert.equal(canOccupySoloSlot(eleven),false);
 assert.equal(soloExpansionQuote(eleven,stats).next,null);
 assert.equal(unlockSoloCitySlot(eleven,stats).ok,false);
 assert.equal(eleven.medals.nation,68);
});


test("a manual permit is used by founding without charging medals again",()=>{
 const empire=restoreEmpire({medals:{cross:3}},{solo:true});
 const score={prestige:115,townHall:1};
 assert.equal(citySlot(empire,score).available,false);
 assert.equal(addEmpireCity(empire,{},score),null);
 assert.equal(unlockSoloCitySlot(empire,score).ok,true);
 assert.equal(empire.medals.cross,1);
 const loaded=restoreEmpire(empire);
 assert.equal(loaded.cityCapacity,2);
 assert.ok(addEmpireCity(loaded,{},score));
 assert.equal(loaded.cities.length,1);
 assert.equal(loaded.medals.cross,1);
 assert.equal(citySlot(loaded,score).available,false);
});
