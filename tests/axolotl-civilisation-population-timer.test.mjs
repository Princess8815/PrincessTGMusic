import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,restoreCivilisation,populationLimit,effectivePopulationLimit,nextPopulationBatch,serializeCivilisation} from "../script/axolotl-civilisation-core.mjs";
const now=1000,options={upgradeAcademy:true,soloLoyalty:true};
const village=(population,loyalty)=>restoreCivilisation({economyVersion:17,huts:2,buildings:{townHall:1,house:1},
  city:{base:{townHall:1,hut:2,house:1}},population,taxRate:100-loyalty,loyalty:{value:loyalty}},now,options);
test("residents leave above the effective cap on the minute timer, including above-base saves",()=>{
 const city=village(8,50);
 assert.equal(populationLimit(city),7);assert.equal(effectivePopulationLimit(city),3);
 assert.equal(city.population,8);assert.deepEqual(nextPopulationBatch(city),{count:-1,seconds:60});
 advanceCivilisation(city,now+35000,{unlimitedOffline:true});
 const resumed=restoreCivilisation(serializeCivilisation(city),now+35000,options);
 assert.equal(resumed.population,8);assert.deepEqual(nextPopulationBatch(resumed),{count:-1,seconds:25});
 advanceCivilisation(resumed,now+59999,{unlimitedOffline:true});
 assert.equal(resumed.population,8);assert.deepEqual(nextPopulationBatch(resumed),{count:-1,seconds:1});
 advanceCivilisation(resumed,now+60000,{unlimitedOffline:true});
 assert.equal(resumed.population,7);assert.deepEqual(nextPopulationBatch(resumed),{count:-1,seconds:60});
});
test("below effective cap the same timer adds residents and stops at the target",()=>{
 const city=village(2,50);
 assert.deepEqual(nextPopulationBatch(city),{count:1,seconds:60});
 advanceCivilisation(city,now+60000,{unlimitedOffline:true});
 assert.equal(city.population,3);
 assert.equal(nextPopulationBatch(city),null);
});
