
import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceCivilisation,restoreCivilisation,serializeCivilisation,startCityBuilding,
  OFFLINE_ECONOMY_LIMIT_MS
} from "../script/axolotl-civilisation-core.mjs";
const start=1_000_000;
const large=()=>restoreCivilisation({
  economyVersion:17,lastTickAt:start,buildings:{storehouse:260},
  resources:{wood:20,food:100,stone:30,iron:11},troops:{warrior:1}
},start);
test("Solo opt-in gains after two hours; normal callers retain the original cap",()=>{
  const solo=large(), capped=large(), until=start+OFFLINE_ECONOMY_LIMIT_MS+3_600_000;
  assert.equal(advanceCivilisation(solo,until,{unlimitedOffline:true}),true);
  assert.equal(advanceCivilisation(capped,until),true);
  assert.equal(solo.resources.wood,20+10800*.15);
  assert.equal(capped.resources.wood,20+7200*.15);
  assert.equal(capped.lastTickAt,until);
  advanceCivilisation(capped,until);
  assert.equal(capped.resources.wood,1100);
  assert.equal(solo.lastTickAt,until);
});

test("very long stable Solo catch-up advances growth and pays upkeep without per-second work",()=>{
  const city=large(), seconds=1_000_000_000, until=start+seconds*1000+700;
  advanceCivilisation(city,until,{unlimitedOffline:true});
  assert.equal(city.resources.wood,150000020);
  assert.equal(city.resources.stone,80000030);
  assert.equal(city.resources.food,0);
  assert.equal(city.lastTickAt,until-700);
  assert.equal(city.troops.warrior,1);
});

test("unlimited fast-forward matches chunked ticks across loyalty, population and building completion",()=>{
  const city=restoreCivilisation({
    economyVersion:17,lastTickAt:start,huts:20,population:3,taxRate:20,buildings:{storehouse:12,farm:2},
    resources:{wood:50,food:50,stone:50,iron:50},loyalty:{value:58,grievance:7,seconds:31}
  },start);
  const plot=1+Object.values(city.city.base).reduce((n,k)=>n+k,0);
  assert.equal(startCityBuilding(city,plot,"hut",start),true);
  const restored=serializeCivilisation(city);
  const batched=restoreCivilisation(structuredClone(restored),start);
  const stepped=restoreCivilisation(structuredClone(restored),start);
  const until=start+5*60*60*1000;
  advanceCivilisation(batched,until,{unlimitedOffline:true});
  for(let time=start+1000;time<=until;time+=1000)advanceCivilisation(stepped,time);
  assert.deepEqual(serializeCivilisation(batched),serializeCivilisation(stepped));
});
