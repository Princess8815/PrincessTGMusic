import test from "node:test";
import assert from "node:assert/strict";
import {CITY_CATALOG,cityPlot,cityPlots,firstCityPlot,nextCityPlot} from "../script/axolotl-civilisation-city-plots.mjs";
import {restoreCivilisation,serializeCivilisation,startCityBuilding,advanceCivilisation,cityBuildQuote,populationLimit,resourceCap,startTraining} from "../script/axolotl-civilisation-core.mjs";
import {barracksCount,barracksLevel,trainingQuote} from "../script/axolotl-civilisation-training.mjs";
import {wallLevel,wallSpace,wallDurability,fortQuote} from "../script/axolotl-civilisation-expeditions.mjs";
import {canResearch} from "../script/axolotl-civilisation-tech.mjs";
const at=10_000;
const rich={food:10000,wood:10000,stone:10000,iron:10000,gold:10000};
const snapshot=s=>JSON.parse(JSON.stringify(serializeCivilisation(s)));
const make=(extra={})=>restoreCivilisation({landCostVersion:2,lastTickAt:at,buildings:{storehouse:60},resources:rich,...extra},at,{upgradeCity:true});
function construct(state,idx,id){
  assert.ok(startCityBuilding(state,idx,id,state.lastTickAt),JSON.stringify(cityBuildQuote(state,idx,id)));
  advanceCivilisation(state,state.construction.finishesAt);
}
test("classic buildings and separate barracks, houses and walls use physical city plots",()=>{
  const s=make();
  assert.equal(cityPlots(s,0).length,33);
  assert.equal(cityPlots(s,0)[0].id,"townHall");
  assert.equal(cityPlots(s,0).at(-1).index,32);
  assert.equal(cityPlots(s,1)[0].index,33);
  for(const id of ["townHall","hut","house","bigHouse","walls","barracks","tavern","feastingHall","school","storehouse","marketplace","rallyStation","workshop","forge","stable","beaconTower","embassy","reliefStation"])assert.ok(CITY_CATALOG[id]);
  const x=nextCityPlot(s)+5;
  construct(s,x,"hut");
  assert.equal(cityPlot(s,x).id,"hut");
  assert.equal(s.land,99);
  const stock=s.resources.wood;
  construct(s,x,"hut");
  assert.equal(cityPlot(s,x).level,2);
  assert.equal(populationLimit(s),2);
  assert.equal(s.land,99);
  assert.ok(s.resources.wood<stock);
  const restored=restoreCivilisation(snapshot(s),s.lastTickAt);
  assert.equal(cityPlot(restored,x).level,2);
  assert.equal(populationLimit(restored),2);
});
test("ten Barracks maximum; a queue unlocks only the troop tiers of its own building",()=>{
  const s=make({huts:30,population:25,techPoints:1000,buildings:{school:3,storehouse:60},techLevels:{informatics:1}});
  assert.equal(canResearch(s,"musterGrounds"),false);
  assert.equal(canResearch(s,"garrisonNetwork"),false);
  const start=nextCityPlot(s);
  for(let i=0;i<10;i++)construct(s,start+i,"barracks");
  assert.equal(barracksCount(s),10);
  assert.equal(cityBuildQuote(s,start+10,"barracks").allowed,false);
  construct(s,start,"barracks");
  assert.equal(barracksLevel(s,1),2);
  assert.equal(barracksLevel(s,2),1);
  assert.match(trainingQuote(s,"scout",2,"2",25).error,/level 2/);
  assert.deepEqual(trainingQuote(s,"scout",2,"split",25).jobs.map(x=>x.slot),[1]);
  assert.ok(startTraining(s,"scout",2,"1",s.lastTickAt));
  const loaded=restoreCivilisation(snapshot(s),s.lastTickAt);
  assert.equal(loaded.training[1].count,2);
  assert.equal(cityPlot(loaded,start).level,2);
});
test("v15 migration keeps active training, prior wall defenses and fixed city positions",()=>{
  const old=restoreCivilisation({landCostVersion:2,huts:2,population:2,
    techLevels:{musterGrounds:4,garrisonNetwork:2,agriculture:1,stoneworking:1,fortifications:2},
    training:{2:{id:"warrior",count:4,finishesAt:at+5000}},expeditions:{forts:{trap:8}}},at,{upgradeLoyalty:true});
  const state=restoreCivilisation(snapshot(old),at,{upgradeCity:true});
  assert.equal(state.economyVersion,16);
  assert.deepEqual(state.city.barracks,[4,4]);
  assert.equal(state.techLevels.garrisonNetwork,0);
  assert.equal(state.training[2].count,4);
  assert.equal(state.expeditions.forts.trap,8);
  assert.equal(wallLevel(state),2);
  const idx=firstCityPlot(state,"walls");
  assert.equal(cityPlot(state,idx).level,2);
  advanceCivilisation(state,at+5000);
  assert.equal(state.troops.warrior,4);
  assert.equal(cityPlot(state,idx).level,2);
});
test("walls gate the fort yard and take no land to expand after building",()=>{
  const s=make();
  assert.match(fortQuote(s,"trap",1).error,/Walls Level/);
  const idx=nextCityPlot(s);
  construct(s,idx,"walls");
  assert.equal(wallLevel(s),1);
  assert.equal(wallSpace(s),550);
  assert.equal(wallDurability(s),1000);
  assert.equal(fortQuote(s,"trap",1).error,undefined);
  construct(s,idx,"walls");
  assert.equal(wallLevel(s),2);
  assert.equal(s.land,99);
  assert.equal(cityBuildQuote(s,idx+1,"walls").allowed,false);
});
test("upgrading Academy or Warehouse applies capacity even after reload",()=>{
  const s=make({buildings:{school:1,storehouse:24},techPoints:1000});
  const stock=resourceCap(s);
  construct(s,firstCityPlot(s,"school"),"school");
  assert.equal(s.buildings.school,1);
  construct(s,firstCityPlot(s,"storehouse"),"storehouse");
  assert.ok(resourceCap(s)>stock);
  const restored=restoreCivilisation(snapshot(s),s.lastTickAt);
  assert.equal(resourceCap(restored),resourceCap(s));
  assert.equal(restored.city.lots[firstCityPlot(s,"school")].level,2);
});
