import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,grossProductionRate,resourceCap,restoreCivilisation,serializeCivilisation,freePopulation,resourceRates,startFieldUpgrade,effectivePopulationLimit,goldTaxPerHour} from "../script/axolotl-civilisation-core.mjs";
import {fieldStats,setFieldProduction} from "../script/axolotl-civilisation-fields.mjs";
const at=1000,options={upgradeAcademy:true,soloLoyalty:true,classicHousing:true,classicResources:true};
const seed={economyVersion:17,city:{base:{townHall:1},lots:{20:{id:"house",level:5}}},population:1000,
  buildings:{townHall:1,farm:2,woodcutter:1,quarry:1,ironMine:1,house:1},fieldLevels:{farm:{1:3},quarry:{0:2}},
  resources:{food:100,wood:100,stone:100,iron:100,gold:100}};
test("Classic crews, production and capacity scale by each field's level",()=>{
  const s=restoreCivilisation(seed,at,options);
  assert.deepEqual([fieldStats(s,"farm",1),fieldStats(s,"quarry",2),fieldStats(s,"ironMine",10)],[
    {workers:10,output:100,capacity:10000},{workers:60,output:300,capacity:30000},{workers:1375,output:5500,capacity:550000}]);
  assert.equal(fieldStats(s,"ironMine",11).capacity,660000);
  assert.deepEqual([s.workers.farm,s.workers.woodcutter,s.workers.quarry,s.workers.ironMine],[70,10,60,25]);
  assert.deepEqual(["food","wood","stone","iron"].map(id=>resourceCap(s,id)),[70000,10000,30000,10000]);
  assert.deepEqual(["food","wood","stone","iron"].map(id=>grossProductionRate(s,id)),[.34,.18,.16,.11]);
  assert.equal(freePopulation(s),835);
  assert.ok(setFieldProduction(s,"food",50));
  assert.equal(s.workers.farm,35);
  assert.equal(grossProductionRate(s,"food"),.25);
  assert.equal(resourceCap(s,"food"),70000);
});
test("production stops at each independent capacity; looted stock and gold above it survive save and reload",()=>{
  const raw={...seed,loyalty:{value:90,grievance:0,seconds:0},taxRate:10,
    resources:{wood:12500.25,food:69999,stone:29999,iron:9999,gold:90000}};
  const s=restoreCivilisation(raw,at,options);
  assert.equal(goldTaxPerHour(s),100);
  assert.equal(resourceRates(s).gold,100/3600);
  advanceCivilisation(s,at+10000,{unlimitedOffline:true});
  const copy=restoreCivilisation(serializeCivilisation(s),at+10000,options);
  assert.deepEqual(copy.resources,{food:70000,wood:12500.25,stone:30000,iron:10000,gold:90000.27});
});
test("hourly gold matches visible taxes and fractional income survives saving",()=>{
  const raw={...seed,loyalty:{value:90,grievance:0,seconds:0},taxRate:10,lastTickAt:at,
    resources:{...seed.resources,gold:90000}};
  const initial=restoreCivilisation(raw,at,options);
  raw.population=effectivePopulationLimit(initial);
  const offline=restoreCivilisation(raw,at,options);
  let online=restoreCivilisation(raw,at,options);
  const expected=goldTaxPerHour(offline);
  for(let i=1;i<=3600;i++){
    advanceCivilisation(online,at+i*1000);
    if(i===37)online=restoreCivilisation(serializeCivilisation(online),at+i*1000,options);
  }
  advanceCivilisation(offline,at+3_600_000,{unlimitedOffline:true});
  assert.equal(offline.resources.gold,90000+expected);
  assert.equal(online.resources.gold,offline.resources.gold);
  assert.equal(online.goldCarry,offline.goldCarry);
  assert.ok(online.resources.gold>resourceCap(online,"wood"));
  assert.equal(goldTaxPerHour({...online,population:1000,taxRate:0}),0);
});
test("field upgrades add only their own capacity and the existing Warehouse bonus compounds",()=>{
  const s=restoreCivilisation({...seed,buildings:{...seed.buildings,storehouse:1},city:{...seed.city,lots:{...seed.city.lots,21:{id:"storehouse",level:2}}}},at,options);
  assert.equal(resourceCap(s,"wood"),12100);
  assert.equal(resourceCap(s,"food"),84700);
  Object.assign(s.resources,{food:200,wood:200,stone:500,iron:600});
  assert.ok(startFieldUpgrade(s,"woodcutter",0,at));
  advanceCivilisation(s,s.construction.finishesAt,{unlimitedOffline:true});
  assert.equal(resourceCap(s,"wood"),36300);
  assert.equal(resourceCap(s,"food"),84700);
});
test("non-Solo saves retain their original resource model",()=>{
  const s=restoreCivilisation(seed,at,{upgradeAcademy:true});
  assert.equal(resourceCap(s,"food"),100);
  assert.equal(fieldStats(s,"farm",1).workers,1);
});

test("one fully staffed level 2 farm no longer produces 18,009 food a minute",()=>{
  const raw={...seed,buildings:{townHall:1,farm:1,house:1},fieldLevels:{farm:{0:2}},lastTickAt:at};
  const online=restoreCivilisation(raw,at,options), offline=restoreCivilisation(raw,at,options);
  assert.equal(grossProductionRate(online,"food"),.23);
  for(let i=1;i<=60;i++)advanceCivilisation(online,at+i*1000);
  advanceCivilisation(offline,at+60000,{unlimitedOffline:true});
  assert.equal(online.resources.food,113.8);
  assert.equal(offline.resources.food,online.resources.food);
  assert.equal(resourceCap(offline,"food"),30000);
  const reloaded=restoreCivilisation(serializeCivilisation(offline),at+60000,options);
  assert.equal(reloaded.resources.food,113.8);
  assert.equal(grossProductionRate(reloaded,"food"),.23);
});