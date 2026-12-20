import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,cityBuildQuote,effectivePopulationLimit,populationLimit,restoreCivilisation,serializeCivilisation,startCityBuilding} from "../script/axolotl-civilisation-core.mjs";
import {cityPlot,nextCityPlot} from "../script/axolotl-civilisation-city-plots.mjs";
import {houseCapacityHelp} from "../script/axolotl-civilisation-plot-inspector.mjs";

test("actual Solo city Houses add five base capacity, then two for every upgrade",()=>{
 const at=1_000_000,materials={food:20000,wood:20000,stone:20000,iron:20000,gold:20000};
 const state=restoreCivilisation({economyVersion:16,landCostVersion:2,lastTickAt:at,land:0,buildings:{storehouse:60},resources:materials},at,{upgradeAcademy:true});
 function build(id,index=nextCityPlot(state)){
  assert.ok(startCityBuilding(state,index,id,state.lastTickAt),JSON.stringify(cityBuildQuote(state,index,id)));
  advanceCivilisation(state,state.construction.finishesAt);
  return index;
 }
 build("hut");build("hut");
 state.taxRate=50;state.loyalty.value=50;
 const base=populationLimit(state),target=effectivePopulationLimit(state),pop=state.population;
 const house=build("house");
 assert.equal(populationLimit(state)-base,5);
 assert.equal(effectivePopulationLimit(state)-target,2);
 assert.equal(state.population,pop);
 const preUpgrade=populationLimit(state);
 build("house",house);
 assert.equal(cityPlot(state,house).level,2);
 assert.equal(populationLimit(state)-preUpgrade,2);
 const reloaded=restoreCivilisation(serializeCivilisation(state),state.lastTickAt);
 assert.equal(populationLimit(reloaded),preUpgrade+2);
});
test("House inspector distinguishes construction, upgrades, effective capacity and residents",()=>{
 assert.match(houseCapacityHelp(0),/new House adds \+5 base capacity.*\+2 each/i);
 assert.match(houseCapacityHelp(2),/upgrade adds \+2 base capacity.*\+5/i);
 const state={population:1,base:10,effective:5,loyalty:50,research:0};
 assert.match(houseCapacityHelp(0,state),/\+5 base capacity.*50% loyalty.*adds 2.*Residents: 1 \/ 5 target/);
 assert.match(houseCapacityHelp(2,{...state,research:3}),/provides 10 base capacity.*\+2 base.*adds \+8/);
});
