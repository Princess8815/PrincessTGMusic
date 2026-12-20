
import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation, populationLimit, effectivePopulationLimit, startBuilding, canBuild, advanceCivilisation, buildingQuote} from "../script/axolotl-civilisation.mjs";
import {researchQuote, startResearch} from "../script/axolotl-civilisation-tech.mjs";
import {TROOPS} from "../script/axolotl-civilisation-military.mjs";

test("House research requires all three resource branches and takes one minute",()=>{
  const techLevels={agriculture:1,forestry:1,stoneworking:1,metallurgy:1};
  for(const id of ["forestry","stoneworking","metallurgy"]){
    const locked=restoreCivilisation({techLevels:{...techLevels,[id]:0},techPoints:1000},1000);
    assert.equal(startResearch(locked,"house",1000),false);
    assert.equal(canBuild(locked,"house"),false);
  }
  let state=restoreCivilisation({techLevels,techPoints:500,resources:{wood:40,stone:30}},1000);
  assert.deepEqual(researchQuote(state,"house"),{cost:5,seconds:60});
  assert.ok(startResearch(state,"house",1000));
  state=restoreCivilisation(JSON.parse(JSON.stringify(state)),1001);
  advanceCivilisation(state,60999);
  assert.equal(canBuild(state,"house"),false);
  advanceCivilisation(state,61000);
  assert.equal(state.techLevels.house,1);
  assert.equal(researchQuote(state,"house"),null);
  assert.deepEqual(buildingQuote("house",0),{costs:{wood:20,stone:10},land:1,seconds:2});
  assert.ok(startBuilding(state,"house",61000));
  assert.equal(state.land,99);
  assert.equal(state.resources.wood,20);
  assert.equal(state.resources.stone,20);
  assert.equal(populationLimit(state),0);
  advanceCivilisation(state,63000);
  assert.equal(populationLimit(state),5);
  state.population=5;state.taxRate=20;
  state=restoreCivilisation(state,63000);
  assert.equal(state.population,5);
  assert.equal(effectivePopulationLimit(state),4);
});

test("all 12 Classic Evony troop types are represented with numeric base stats",()=>{
  assert.equal(TROOPS.length,12);
  assert.equal(new Set(TROOPS.map(t=>t.name)).size,12);
  assert.ok(TROOPS.every(t=>t.name.startsWith("Axolotl ") && ["attack","defense","hp","speed","range","load","food","population","seconds"].every(k=>Number.isInteger(t[k]) && t[k]>0)));
  assert.equal(TROOPS.find(t=>t.name==="Axolotl Worker").attack,5);
  assert.equal(TROOPS.find(t=>t.name==="Axolotl Scout").speed,3000);
  assert.equal(TROOPS.find(t=>t.name==="Axolotl Transporter").load,5000);
  assert.equal(TROOPS.find(t=>t.name==="Axolotl Catapult").range,1500);
});
