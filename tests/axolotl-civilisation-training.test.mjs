
import assert from "node:assert/strict";
import {test} from "node:test";
import {restoreCivilisation,serializeCivilisation,nextPopulationBatch,advanceCivilisation,startTraining,setTaxRate,freePopulation,startBuilding,resourceCap,capacityForStorehouses,gather,resourceRates} from "../script/axolotl-civilisation-core.mjs";
import {TROOP_BY_ID,trainingQuote,trainSeconds,troopCosts,armyFoodPerHour} from "../script/axolotl-civilisation-training.mjs";
import {techUnlocked, startResearch, researchQuote} from "../script/axolotl-civilisation-tech.mjs";

import {itemOffer,emptyShop} from "../script/axolotl-civilisation-shop-core.mjs";

const fresh=(opts={})=>restoreCivilisation({
  huts:20, population:12, resources:{food:10000,wood:10000,stone:10000,iron:10000}, buildings:{school:10,farm:11,storehouse:50},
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
  assert.equal(state.resources.food,9590); // 2 Warriors then 5 Workers
  assert.equal(state.resources.wood,9050);
  assert.equal(state.resources.iron,9850);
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

test("Storehouse construction compounds whole capacity 100 to 110 to 121 for all materials",()=>{
  const at=1000;
  const state=restoreCivilisation({huts:1,population:1,buildings:{woodcutter:1},workers:{woodcutter:1},
    taxRate:100,resources:{food:100,wood:100,stone:100,iron:100,gold:100}},at);
  assert.equal(resourceCap(state),100);
  assert.ok(startBuilding(state,"storehouse",at));
  assert.equal(resourceCap(state),100);
  const pending=JSON.parse(JSON.stringify(serializeCivilisation(state)));
  assert.equal(pending.economyVersion,6);
  const restored=restoreCivilisation(pending,at);
  assert.equal(restored.construction.id,"storehouse");
  advanceCivilisation(state,3000);
  assert.equal(resourceCap(state),110);
  assert.ok(startBuilding(state,"storehouse",3000));
  advanceCivilisation(state,5020);
  assert.equal(resourceCap(state),121);
  while(gather(state.resources,"stone",resourceCap(state))){}
  assert.equal(state.resources.stone,121);
  assert.equal(state.resources.gold,102); // Two seconds beyond base cap before the resident leaves.
  const roundtrip=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(state))),5020);
  assert.equal(roundtrip.resources.stone,121);
  assert.equal(resourceCap(roundtrip),121);
  assert.equal(capacityForStorehouses(1000),1e12);
  const crate = itemOffer(roundtrip,emptyShop(),{item:"iron",server:"solo",action:"buy"},5020,()=>2);
  assert.equal(crate.amount,21);
});

test("classic prices protect against unaffordable recruitment and charge exact materials only once",()=>{
  const state=fresh({economyVersion:6,huts:10,population:8,buildings:{storehouse:5},workers:{},
    resources:{food:120,wood:149.99,iron:100}});
  assert.deepEqual(troopCosts(TROOP_BY_ID.worker),{food:50,wood:150,iron:10});
  assert.deepEqual(troopCosts(TROOP_BY_ID.catapult,2),{food:10000,wood:10000,stone:16000,iron:2400});
  const before=JSON.stringify(state);
  assert.equal(startTraining(state,"worker",1,"1",1000),false);
  assert.equal(JSON.stringify(state),before);
  assert.match(trainingQuote(state,"worker",2,"split",freePopulation(state)).error,/storage/);
  gather(state.resources,"wood",resourceCap(state));
  assert.ok(startTraining(state,"worker",1,"1",1000));
  assert.equal(state.resources.wood,.99);
  assert.equal(state.resources.food,70);
  assert.equal(state.resources.iron,90);
  assert.equal(state.population,7);
});

test("only trained troops start charging hourly food upkeep",()=>{
  const state=restoreCivilisation({economyVersion:6,resources:{food:100},techLevels:{musterGrounds:1,garrisonNetwork:1},
    training:{1:{id:"worker",count:1,finishesAt:51000}}},1000);
  assert.equal(armyFoodPerHour(state),0);
  advanceCivilisation(state,51000);
  assert.equal(armyFoodPerHour(state),2);
  assert.equal(state.resources.food,100);
  assert.equal(resourceRates(state).food,-2/3600);
  advanceCivilisation(state,68000);
  assert.equal(state.resources.food,100);
  assert.equal(state.armyUpkeepCarry,34);
  const loaded=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(state))),68000);
  advanceCivilisation(loaded,69000);
  assert.equal(loaded.resources.food,99.99);
  assert.equal(loaded.armyUpkeepCarry,0);
});
test("active and capped offline play charge the same combined food upkeep",()=>{
  const at=1000;
  const seed={economyVersion:6,resources:{food:100},troops:{warrior:4,archer:2,worker:1}};
  const offline=restoreCivilisation(seed,at);
  const active=restoreCivilisation(seed,at);
  assert.equal(armyFoodPerHour(offline),32);
  for(let i=1;i<=7200;i++) advanceCivilisation(active,at+i*1000);
  advanceCivilisation(offline,at+3*3600000);
  assert.equal(active.resources.food,36);
  assert.equal(offline.resources.food,36);
  assert.equal(offline.armyUpkeepCarry,active.armyUpkeepCarry);
  advanceCivilisation(offline,at+3*3600000);
  assert.equal(offline.resources.food,36);
});
test("army upkeep adds to villager consumption without changing gross farm production",()=>{
  const state=restoreCivilisation({economyVersion:6,huts:2,population:2,
    buildings:{farm:1},workers:{farm:1},resources:{food:100},troops:{warrior:12}},1000);
  assert.equal(resourceRates(state).food,-.91);
  advanceCivilisation(state,2000);
  assert.equal(state.resources.food,99.09);
});
