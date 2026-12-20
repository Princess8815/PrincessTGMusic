import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation,serializeCivilisation,populationLimit,effectivePopulationLimit,nextPopulationBatch,cityBuildQuote,startCityBuilding,advanceCivilisation} from "../script/axolotl-civilisation-core.mjs";
import {classicBuildGate} from "../script/axolotl-civilisation-build-requirements.mjs";
import {plotQuote} from "../script/axolotl-civilisation-fields.mjs";
import {cityPlot} from "../script/axolotl-civilisation-city-plots.mjs";
const at=10_000,opts={upgradeAcademy:true,soloLoyalty:true,classicHousing:true};
const source={economyVersion:17,resources:{wood:100,stone:100,food:100},buildings:{townHall:1},city:{base:{townHall:1}}};
test("Solo can build House without a Hut; only House is available for housing",()=>{
 const city=restoreCivilisation(source,at,opts);
 for(const id of ["hut","bigHouse","mansion","castle"])assert.equal(cityBuildQuote(city,22,id),null);
 assert.ok(startCityBuilding(city,22,"house",at));
 advanceCivilisation(city,city.construction.finishesAt,{unlimitedOffline:true});
 assert.equal(populationLimit(city),100);
 assert.equal(city.population,0);
 assert.deepEqual(nextPopulationBatch(city),{count:5,seconds:60});
});
test("unbounded House levels survive construction, saves and loyalty math",()=>{
 const rich={food:1e12,wood:1e12,stone:1e12,iron:1e12,gold:1e12},capital={...source,keptStock:true,resources:rich,
    buildings:{townHall:10,house:1},city:{base:{townHall:1},lots:{22:{id:"house",level:10}}},loyalty:{value:58},taxRate:42};
 const city=restoreCivilisation(capital,at,opts);
 assert.equal(populationLimit(city),5500);
 assert.equal(effectivePopulationLimit(city),3190);
 assert.deepEqual(nextPopulationBatch(city),{count:275,seconds:60});
 assert.ok(startCityBuilding(city,22,"house",at));
 const restored=restoreCivilisation(serializeCivilisation(city),at,opts);
 advanceCivilisation(restored,restored.construction.finishesAt,{unlimitedOffline:true});
 const copy=restoreCivilisation(serializeCivilisation(restored),restored.lastTickAt,opts);
 assert.equal(cityPlot(copy,22).level,11);
 assert.equal(populationLimit(copy),6600);
 assert.ok(cityBuildQuote(copy,22,"house").seconds>0);
 copy.population=effectivePopulationLimit(copy)+210;
 assert.equal(nextPopulationBatch(copy).count,-210);
});
test("already-paid legacy Hut becomes a House job without spending any more resources",()=>{
 const raw={...source,construction:{id:"hut",plot:22,finishesAt:at+1900}};
 const city=restoreCivilisation(raw,at,opts);
 assert.equal(city.construction.id,"house");
 assert.equal(city.construction.finishesAt,at+1900);
 advanceCivilisation(city,at+1900,{unlimitedOffline:true});
 assert.equal(cityPlot(city,22).id,"house");
 assert.equal(city.huts,0);
 assert.equal(populationLimit(city),100);
 assert.equal(city.resources.wood,100);
});
test("Classic Solo uses 5% of housing, not 5% of the remaining gap, and clamps at the hidden target",()=>{
 const make=population=>restoreCivilisation({...source,population,buildings:{townHall:1,house:1},
   city:{base:{townHall:1},lots:{22:{id:"house",level:2}}},taxRate:50,loyalty:{value:50}},at,opts);
 for(const [before,change] of [[20,15],[120,15],[149,1],[150,0],[152,-2],[290,-15]]){
   const city=make(before);
   assert.deepEqual(nextPopulationBatch(city),change?{count:change,seconds:60}:null);
   advanceCivilisation(city,at+60000,{unlimitedOffline:true});
   assert.equal(city.population,before+change);
 }
});
test("Classic countdown resumes after saving and catches up in one-minute batches offline",()=>{
 const city=restoreCivilisation({...source,buildings:{townHall:1,house:1},
   city:{base:{townHall:1},lots:{22:{id:"house",level:1}}}},at,opts);
 advanceCivilisation(city,at+45000,{unlimitedOffline:true});
 assert.equal(city.population,0);
 const resumed=restoreCivilisation(serializeCivilisation(city),at+45000,opts);
 assert.deepEqual(nextPopulationBatch(resumed),{count:5,seconds:15});
 advanceCivilisation(resumed,at+59000,{unlimitedOffline:true});
 assert.deepEqual(nextPopulationBatch(resumed),{count:5,seconds:1});
 advanceCivilisation(resumed,at+120000,{unlimitedOffline:true});
 assert.equal(resumed.population,10);
 assert.deepEqual(nextPopulationBatch(resumed),{count:5,seconds:60});
});
test("a saved six-minute timer resumes safely after switching to 60 seconds",()=>{
 const city=restoreCivilisation({...source,growthSeconds:270,populationTrend:1,buildings:{townHall:1,house:1},
   city:{base:{townHall:1},lots:{22:{id:"house",level:1}}}},at,opts);
 assert.equal(city.population,0);
 assert.deepEqual(nextPopulationBatch(city),{count:5,seconds:1});
 advanceCivilisation(city,at+1000,{unlimitedOffline:true});
 assert.equal(city.population,5);
 assert.deepEqual(nextPopulationBatch(city),{count:5,seconds:60});
});
test("Solo House, Hospital and fields require another script at every tenth level",()=>{
 const raw={...source,keptStock:true,buildings:{townHall:10,house:1,hospital:1,farm:1},fieldLevels:{farm:{0:29}},
   city:{base:{townHall:1},lots:{22:{id:"house",level:19},23:{id:"hospital",level:1}}},
   resources:{food:1e12,wood:1e12,stone:1e12,iron:1e12,gold:1e12}};
 const city=restoreCivilisation(raw,at,opts);
 assert.equal(cityBuildQuote(city,22,"house",{scripts:1}).allowed,false);
 assert.equal(cityBuildQuote(city,22,"house",{scripts:2}).scriptCost,2);
 assert.equal(cityBuildQuote(city,22,"house",{scripts:2}).allowed,true);
 assert.match(cityBuildQuote(city,22,"house",{scripts:1}).reason,/2 Builder.s Scripts/);
 assert.equal(plotQuote(city,"farm",0,{scripts:3}).scriptCost,3);
 assert.equal(plotQuote(city,"farm",0,{scripts:2}).requirements.length,1);
 for(const [level,need] of [[9,0],[10,1],[11,0],[20,2],[30,3],[100,10],[101,0]]){
   assert.equal(classicBuildGate(city,"hospital",level,100).scriptCost,need);
 }
 assert.equal(classicBuildGate({...city,classicHousing:false},"house",20,0).scriptCost,0);
});
