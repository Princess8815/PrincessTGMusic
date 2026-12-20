import test from "node:test";
import assert from "node:assert/strict";
import {soloHouseCapacity,isRemovedSoloHousing,migrateSoloHousing,MAX_SOLO_MATERIALIZED_PLOTS} from "../script/axolotl-civilisation-solo-housing.mjs";
import {CITY_CATALOG,cityPlot,CITY_WALL_INDEX} from "../script/axolotl-civilisation-city-plots.mjs";
const baseCounts=totals=>Object.fromEntries(Object.keys(CITY_CATALOG).map(id=>[id,totals[id]??0]));
test("House capacity doubles at level 1 and follows classic growth without a gameplay level cap",()=>{
 assert.equal(soloHouseCapacity(0),0);
 assert.equal(soloHouseCapacity(1),100);
 assert.equal(soloHouseCapacity(5),1500);
 assert.equal(soloHouseCapacity(10),5500);
 assert.equal(soloHouseCapacity(11),6600);
 assert.equal(soloHouseCapacity(Number.MAX_SAFE_INTEGER),Number.MAX_SAFE_INTEGER);
 assert.equal(soloHouseCapacity(NaN),0);
 assert.equal(soloHouseCapacity(-1),0);
 assert.equal(soloHouseCapacity(1.5),0);
 for(const id of ["hut","bigHouse","mansion","castle"])assert.ok(isRemovedSoloHousing(id));
 assert.equal(isRemovedSoloHousing("house"),false);
});
test("mixed implicit and explicit lots migrate in place with existing upgrades and barracks slots",()=>{
 const state={economyVersion:17,huts:2,buildings:{house:2,bigHouse:1,townHall:3,rallyStation:2},
   construction:{id:"bigHouse",plot:5,finishesAt:31_000,recordedMs:30_000,jobId:"paid-upgrade"},buildTimes:{"c:5:2":25_000},
   city:{base:baseCounts({townHall:1,walls:1,hut:2,house:1,bigHouse:1,mansion:1,barracks:2,rallyStation:1}),
     levels:{walls:3},housing:{mansion:1,castle:1},barracks:[2,5],
     lots:{3:{id:"hut",level:4},5:{id:"bigHouse",level:2},11:{id:"house",level:3},19:{id:"castle",level:3}},
     plan:{hall:5,roads:[1,7]}}};
 const end=19,before=Array.from({length:end+1},(_,i)=>cityPlot(state,i));
 assert.equal(before[1].id,undefined);
 const existingHistory=state.buildTimes,priorBarracks=state.city.barracks,priorPlan=state.city.plan;
 assert.equal(migrateSoloHousing(state),state);
 for(let i=0;i<=end;i++){
   const was=before[i],plot=cityPlot(state,i);
   assert.deepEqual([plot.id,plot.level,plot.slot],[isRemovedSoloHousing(was.id)?"house":was.id,was.level,was.slot],"plot "+i);
 }
 assert.equal(cityPlot(state,CITY_WALL_INDEX).level,3);
 assert.equal(state.city.barracks,priorBarracks);assert.equal(state.city.plan,priorPlan);
 assert.deepEqual(state.city.housing,{mansion:0,castle:0});assert.equal(state.huts,0);
 assert.equal(state.buildings.house,7);assert.equal(state.buildings.bigHouse,0);
 assert.equal(state.buildTimes,existingHistory);
 assert.deepEqual(state.construction,{id:"house",plot:5,finishesAt:31_000,recordedMs:30_000,jobId:"paid-upgrade"});
 const once=JSON.stringify(state);
 migrateSoloHousing(state);
 assert.equal(JSON.stringify(state),once);
});
test("an unindexed paid House replacement preserves timing and snaps to the old next open post-base plot",()=>{
 const base=baseCounts({townHall:1,house:1,rallyStation:1}),lots={3:{id:"house",level:7}};
 const state={economyVersion:17,huts:0,buildings:{house:2,rallyStation:1},city:{base,lots,housing:{},barracks:[]},
   construction:{id:"mansion",finishesAt:8_000,recordedMs:7_500}};
 migrateSoloHousing(state);
 assert.equal(state.city.base,base);
 assert.deepEqual(state.city.lots,lots);
 assert.deepEqual(state.construction,{id:"house",plot:4,finishesAt:8_000,recordedMs:7_500});
 assert.equal(state.buildings.house,2);
});
test("oversized implicit imports are rejected before modifying the city; cities without old housing are untouched",()=>{
 const state={huts:MAX_SOLO_MATERIALIZED_PLOTS+1,buildings:{house:0},city:{base:baseCounts({hut:MAX_SOLO_MATERIALIZED_PLOTS+1}),lots:{},housing:{}}};
 const before=JSON.stringify(state);
 assert.throws(()=>migrateSoloHousing(state),/too many implicit plots/);
 assert.equal(JSON.stringify(state),before);
 const onlyHouse={huts:0,buildings:{house:1_500_000},city:{base:baseCounts({house:1_500_000}),lots:{},housing:{}}};
 const housing=onlyHouse.city;
 assert.equal(migrateSoloHousing(onlyHouse),onlyHouse);
 assert.equal(onlyHouse.city,housing);
 const noCity={huts:5};assert.equal(migrateSoloHousing(noCity),noCity);assert.equal(noCity.huts,5);
});
