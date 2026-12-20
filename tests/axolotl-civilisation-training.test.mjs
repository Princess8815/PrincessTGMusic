
import assert from "node:assert/strict";
import {test} from "node:test";
import {restoreCivilisation,serializeCivilisation,nextPopulationBatch,advanceCivilisation,startTraining,setTaxRate,freePopulation,startBuilding} from "../script/axolotl-civilisation-core.mjs";
import {TROOP_BY_ID,trainingQuote,trainSeconds} from "../script/axolotl-civilisation-training.mjs";
import {techUnlocked, startResearch, researchQuote} from "../script/axolotl-civilisation-tech.mjs";

const fresh=(opts={})=>restoreCivilisation({
  huts:20, population:12, resources:{food:100}, buildings:{school:10,farm:11},
  workers:{farm:2}, techLevels:{musterGrounds:1,garrisonNetwork:3}, ...opts,
},1000);

test("training spends only unassigned population and balances free queues without double charging",()=>{
  const state=fresh();
  assert.ok(startTraining(state,"warrior",2,"2",1000));
  assert.equal(freePopulation(state),8);
  assert.deepEqual(trainingQuote(state,"worker",5,"split",freePopulation(state)).jobs.map(x=>[x.slot,x.count]),[[1,3],[3,2]]);
  assert.ok(startTraining(state,"worker",5,"split",1000));
  assert.equal(state.population,5);
  assert.equal(state.workers.farm,2);
  const before=JSON.stringify(state);
  assert.equal(startTraining(state,"worker",1,"split",1000),false);
  assert.equal(JSON.stringify(state),before);
  assert.ok(trainingQuote(state,"worker",4,"split",freePopulation(state)).error.includes("free population"));
});

test("training jobs survive reload and grant each batch once",()=>{
  const state=fresh();
  assert.ok(startTraining(state,"worker",3,"split",1000));
  const persisted=JSON.parse(JSON.stringify(serializeCivilisation(state)));
  assert.equal(persisted.economyVersion,6);
  const loaded=restoreCivilisation(persisted,40000);
  advanceCivilisation(loaded,50999);
  assert.equal(loaded.troops.worker,0);
  advanceCivilisation(loaded,51000);
  assert.equal(loaded.troops.worker,3);
  assert.deepEqual(loaded.training,{});
  advanceCivilisation(loaded,18000000);
  assert.equal(loaded.troops.worker,3);
  assert.equal(loaded.economyVersion,6);
});

test("recruiting makes room for growth; over-cap loss mirrors births and preserves assignments when possible",()=>{
  const state=fresh({huts:240,population:240,buildings:{farm:51},workers:{farm:224},taxRate:0});
  setTaxRate(state,100);
  assert.deepEqual(nextPopulationBatch(state),{count:-2,seconds:60});
  advanceCivilisation(state,61000);
  assert.equal(state.population,238); assert.equal(state.workers.farm,224);
  setTaxRate(state,0);
  assert.deepEqual(nextPopulationBatch(state),{count:1,seconds:60});
  const exact=fresh({huts:12,population:12});
  assert.equal(nextPopulationBatch(exact),null);
  assert.ok(startTraining(exact,"worker",1,"1",1000));
  assert.deepEqual(nextPopulationBatch(exact),{count:1,seconds:60});
});

test("Evony gates map Academy tiers to schools and preserve cross-tree prerequisites",()=>{
  const state=fresh({techPoints:1e7,techLevels:{agriculture:1,forestry:5,militaryScience:3,metalCasting:1}});
  assert.equal(techUnlocked(state,"compass"),true);
  assert.equal(techUnlocked(state,"archery"),false);
  assert.equal(techUnlocked(state,"construction"),false);
  state.techLevels.militaryScience=4;
  state.techLevels.metalCasting=2;
  assert.equal(techUnlocked(state,"archery"),true);
  assert.equal(techUnlocked(state,"construction"),true);
  state.buildings.school=3;
  assert.equal(techUnlocked(state,"archery"),false);
  state.buildings.school=10;
  assert.ok(startResearch(state,"archery",1000));
  assert.equal(serializeCivilisation(state).economyVersion,6);
  for (const id of ["musterGrounds","garrisonNetwork"]) {
    state.techLevels[id]=10;
    assert.equal(researchQuote(state,id),null);
  }
});

test("high-tier units check both barracks level and specific research",()=>{
  const state=fresh();
  state.techLevels.musterGrounds=10;
  state.techLevels.metalCasting=10;
  assert.match(trainingQuote(state,"catapult",1,"1",10).error,/locked/);
  state.techLevels.archery=10;
  assert.ok(startTraining(state,"catapult",1,"1",1000));
  assert.equal(state.population,4);
  assert.ok(trainSeconds(state,TROOP_BY_ID.catapult)<TROOP_BY_ID.catapult.seconds);
});

test("legacy villages without military progress still write the original v5 shape",()=>{
  const state=restoreCivilisation({huts:9, population:3},1000);
  const cloud=serializeCivilisation(state);
  assert.equal(cloud.economyVersion,5);
  assert.equal(cloud.troops,undefined);
  assert.equal(cloud.training,undefined);
  assert.equal(cloud.techLevels.musterGrounds,undefined);
  assert.equal(restoreCivilisation(cloud,1000).troops.worker,0);
});

test("construction research speeds new buildings without changing materials",()=>{
  const state=fresh({huts:0,techLevels:{agriculture:1,forestry:5,metalCasting:2,construction:5},
    resources:{wood:100,food:100}});
  assert.ok(startBuilding(state,"hut",1000));
  assert.equal(state.construction.finishesAt,1000+1333);
  assert.equal(state.resources.wood,90);
});
