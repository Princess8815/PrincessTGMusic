import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation,serializeCivilisation,populationLimit,effectivePopulationLimit,nextPopulationBatch,cityBuildQuote,startCityBuilding,advanceCivilisation} from "../script/axolotl-civilisation-core.mjs";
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
 assert.deepEqual(nextPopulationBatch(city),{count:1,seconds:60});
});
test("unbounded House levels survive construction, saves and loyalty math",()=>{
 const rich={food:1e12,wood:1e12,stone:1e12,iron:1e12,gold:1e12},capital={...source,keptStock:true,resources:rich,
    buildings:{townHall:10,house:1},city:{base:{townHall:1},lots:{22:{id:"house",level:10}}},loyalty:{value:58},taxRate:42};
 const city=restoreCivilisation(capital,at,opts);
 assert.equal(populationLimit(city),5500);
 assert.equal(effectivePopulationLimit(city),3190);
 assert.deepEqual(nextPopulationBatch(city),{count:31,seconds:60});
 assert.ok(startCityBuilding(city,22,"house",at));
 const restored=restoreCivilisation(serializeCivilisation(city),at,opts);
 advanceCivilisation(restored,restored.construction.finishesAt,{unlimitedOffline:true});
 const copy=restoreCivilisation(serializeCivilisation(restored),restored.lastTickAt,opts);
 assert.equal(cityPlot(copy,22).level,11);
 assert.equal(populationLimit(copy),6600);
 assert.ok(cityBuildQuote(copy,22,"house").seconds>0);
 copy.population=effectivePopulationLimit(copy)+210;
 assert.equal(nextPopulationBatch(copy).count,-2);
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
