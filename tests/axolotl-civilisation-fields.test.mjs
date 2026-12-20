import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation,serializeCivilisation,advanceCivilisation,startBuilding,startFieldUpgrade,freePopulation,resourceRates,grossProductionRate,canBuild,populationLimit} from "../script/axolotl-civilisation-core.mjs";
import {fieldLevel,fieldCapacity,fieldCrew,plotQuote,setFieldProduction} from "../script/axolotl-civilisation-fields.mjs";
const now=1000000;
const make=(extra={})=>restoreCivilisation({economyVersion:13,landCostVersion:2,huts:12,population:10,land:100,
 builds:0,buildings:{farm:1,woodcutter:1,quarry:1,ironMine:1},resources:{food:30,wood:100,iron:100,stone:100},...extra},now,{upgradeFields:true});
const persisted=s=>JSON.parse(JSON.stringify(serializeCivilisation(s)));
test("old resource buildings migrate in place as independent level-one fields; upgrading uses no land",()=>{
  const s=make({buildings:{farm:2,woodcutter:1}});
  assert.equal(fieldLevel(s,"farm",0),1);
  assert.equal(fieldLevel(s,"farm",1),1);
  assert.equal(fieldCapacity(s,"farm"),2);
  assert.equal(freePopulation(s),7);
  assert.equal(startFieldUpgrade(s,"farm",null,now),false);
  assert.equal(startFieldUpgrade(s,"farm",9,now),false);
  assert.ok(startFieldUpgrade(s,"farm",1,now));
  assert.equal(s.land,100);
  assert.equal(s.construction.field,1);
  assert.equal(fieldLevel(s,"farm",1),1);
  const done=s.construction.finishesAt;
  const r=restoreCivilisation(persisted(s),done);
  advanceCivilisation(r,done);
  assert.equal(r.buildings.farm,2);
  assert.equal(fieldLevel(r,"farm",0),1);
  assert.equal(fieldLevel(r,"farm",1),2);
  assert.equal(fieldCapacity(r,"farm"),4);
  assert.equal(fieldCrew(12),78);
  assert.equal(freePopulation(r),5);
  assert.equal(grossProductionRate(r,"food"),8);
  assert.equal(r.land,100);
});
test("short staffing uses free population without deleting it; reducing output releases workers",()=>{
  const s=make({population:2});
  assert.equal(freePopulation(s),0);
  assert.equal(s.population,2);
  assert.equal(Object.values(s.workers).reduce((a,b)=>a+b,0),2);
  for(const id of ["food","wood","stone","iron"])setFieldProduction(s,id,0);
  assert.equal(freePopulation(s),2);
  assert.equal(grossProductionRate(s,"food"),0);
});
test("only troops eat and zero food never starves civilians living in the city",()=>{
  const s=make({population:5,troops:{warrior:2},resources:{food:0},buildings:{}});
  assert.equal(resourceRates(s).food,-6);
  advanceCivilisation(s,now+59000);
  assert.equal(s.population,5);
  assert.equal(s.starvationCarry,0);
  assert.equal(s.resources.food,0);
  const r=make({population:5,resources:{food:25},buildings:{}});
  advanceCivilisation(r,now+2000);
  assert.equal(r.resources.food,25);
});
test("land remains the constraint after the surveyed field allotment and previous housing cap",()=>{
  const s=make({huts:1200,buildings:{farm:1100,house:5},population:2});
  assert.equal(s.huts,1200);
  assert.equal(s.buildings.farm,1100);
  assert.equal(populationLimit(s),1200);
  assert.equal(plotQuote(s,"quarry").land,1);
  assert.ok(canBuild(s,"quarry"));
  assert.ok(startBuilding(s,"quarry",now));
  assert.equal(s.land,99);
  const end=s.construction.finishesAt;advanceCivilisation(s,end);
  assert.equal(s.buildings.quarry,1);
  assert.equal(fieldLevel(s,"quarry",0),1);
  s.land=0;assert.equal(canBuild(s,"farm"),false);
});

test("housing can still be built above the old count ceiling, retaining the normal land footprint",()=>{
  const s=make({huts:1200,buildings:{storehouse:180},resources:{wood:100000000},population:10});
  assert.ok(startBuilding(s,"hut",now));
  assert.equal(s.land,99);
  advanceCivilisation(s,s.construction.finishesAt);
  assert.equal(s.huts,1201);
});
