
import {test} from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,restoreCivilisation,resourceRates,startBuilding,assignWorker,workerLimit} from "../script/axolotl-civilisation.mjs";
import {acquireLand,landLimit,landPurchaseGain,researchQuote,startResearch,techPointRate} from "../script/axolotl-civilisation-tech.mjs";

test("schools earn 0.1 points per second without workers; staffed research facilities use the same worker formula",()=>{
  const state=restoreCivilisation({wood:25,stone:10,iron:10,huts:3,population:3,food:100},0);
  assert.equal(startBuilding(state,"school",0),true);
  advanceCivilisation(state,2000);
  assert.equal(state.techPoints,0);
  advanceCivilisation(state,3000);
  assert.equal(state.techPoints,10);
  assert.equal(startBuilding(state,"researchFacility",3000),true);
  advanceCivilisation(state,5000);
  assert.equal(state.techPoints,30);
  assert.equal(workerLimit(state,"researchFacility"),1);
  assert.equal(assignWorker(state,"researchFacility",1),true);
  assert.equal(assignWorker(state,"researchFacility",1),false);
  assert.equal(techPointRate(state),120);
  advanceCivilisation(state,6000);
  assert.equal(state.techPoints,150);
});

test("Agriculture unlocks branches at level one and compounds production without discounting food upkeep",()=>{
  const state=restoreCivilisation({huts:5,population:5,buildings:{farm:5},workers:{farm:5},techPoints:2000},0);
  assert.equal(resourceRates(state).food,0.5);
  assert.deepEqual(researchQuote(state,"agriculture"),{cost:1,seconds:5});
  assert.equal(startResearch(state,"forestry",0),false);
  assert.equal(startResearch(state,"agriculture",0),true);
  assert.equal(state.techPoints,1900);
  advanceCivilisation(state,4999);
  assert.equal(state.techLevels.agriculture,0);
  advanceCivilisation(state,5000);
  assert.equal(state.techLevels.agriculture,1);
  assert.equal(resourceRates(state).food,1.05); // 5.5 × 1.1 - 5
  assert.equal(startResearch(state,"agriculture",5000),true);
  advanceCivilisation(state,35000);
  assert.equal(state.techLevels.agriculture,2);
  assert.equal(resourceRates(state).food,1.66); // 5.5 × 1.21 - 5, rounded to cents
  assert.equal(startResearch(state,"metallurgy",35000),true);
});

test("the three production branches boost only their own resource",()=>{
  const state=restoreCivilisation({huts:5,population:5,
    buildings:{farm:1,woodcutter:1,quarry:1,ironMine:1},workers:{farm:1,woodcutter:1,quarry:1,ironMine:1},
    techLevels:{agriculture:1,forestry:1,stoneworking:2,metallurgy:3}},0);
  assert.deepEqual(resourceRates(state),{food:-3.79,wood:1.21,stone:1.33,iron:1.46,gold:0});
});

test("Land Management compounds base capacity and new purchases without changing already-used land",()=>{
  const state=restoreCivilisation({landCostVersion:2,land:94,gold:60,techPoints:2000,techLevels:{agriculture:1}},0);
  assert.equal(acquireLand(state),false);
  assert.equal(startResearch(state,"landManagement",0),true);
  advanceCivilisation(state,5000);
  assert.equal(landLimit(state),110);
  assert.equal(state.land,104);
  assert.equal(landPurchaseGain(state),11);
  assert.equal(acquireLand(state),true);
  assert.deepEqual([state.resources.gold,state.land,landLimit(state)],[40,115,121]);
  assert.equal(startResearch(state,"landManagement",5000),true);
  advanceCivilisation(state,35000);
  assert.equal(landLimit(state),132);
  assert.equal(landPurchaseGain(state),12);
  assert.equal(acquireLand(state),true);
  const restored=restoreCivilisation(JSON.parse(JSON.stringify(state)),35000);
  assert.deepEqual([restored.land,landLimit(restored)],[138,144]);
});

test("weeks-long research finishes offline and accrued points survive both building and research deadlines",()=>{
  const source={techLevels:{agriculture:9},techPoints:5000000,wood:60,stone:20};
  const village=restoreCivilisation(source,0);
  assert.deepEqual(researchQuote(village,"agriculture"),{cost:50000,seconds:1814400});
  assert.equal(startResearch(village,"agriculture",0),true);
  assert.equal(startBuilding(village,"school",0),true);
  const saved=JSON.parse(JSON.stringify(village));
  const loaded=restoreCivilisation(saved,1814400000);
  advanceCivilisation(loaded,1814400000);
  assert.equal(loaded.techLevels.agriculture,10);
  assert.equal(loaded.research,null);
  assert.equal(loaded.techPoints,71980);
  assert.equal(advanceCivilisation(loaded,1814400000),false);
  assert.equal(loaded.techPoints,71980);
  assert.equal(loaded.lastTickAt,1814400000);
  assert.equal(researchQuote(loaded,"agriculture"),null);
  assert.equal(startResearch(loaded,"agriculture",1814400000),false);
});
