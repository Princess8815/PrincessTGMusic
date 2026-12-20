import test from "node:test";
import assert from "node:assert/strict";
import {restoreCivilisation,serializeCivilisation,startCityBuilding,advanceCivilisation,cityBuildQuote,populationLimit,startTraining,startBuilding,startFieldUpgrade,resourceRates} from "../script/axolotl-civilisation-core.mjs";
import {firstCityPlot,nextCityPlot,cityPlot,CITY_WALL_INDEX} from "../script/axolotl-civilisation-city-plots.mjs";
import {canResearch,researchQuote,startResearch,techPointRate} from "../script/axolotl-civilisation-tech.mjs";
import {hallRequirements} from "../script/axolotl-civilisation-town-hall.mjs";
import {fieldLevel} from "../script/axolotl-civilisation-fields.mjs";
import {dispatchDungeon} from "../script/axolotl-civilisation-expeditions.mjs";
const at=1000000;
const rich={food:20000,wood:20000,stone:20000,iron:20000,gold:20000};
const make=(extra={})=>restoreCivilisation({economyVersion:16,landCostVersion:2,lastTickAt:at,land:0,buildings:{storehouse:60},resources:rich,...extra},at,{upgradeAcademy:true});
const save=s=>JSON.parse(JSON.stringify(serializeCivilisation(s)));
const build=(s,id,i=nextCityPlot(s))=>{
  assert.ok(startCityBuilding(s,i,id,s.lastTickAt),JSON.stringify(cityBuildQuote(s,i,id)));
  advanceCivilisation(s,s.construction.finishesAt);
  return i;
};
test("fresh cities have passive resources, can build and farm without land, and start with Town Hall",()=>{
  const s=restoreCivilisation(null,at,{upgradeAcademy:true});
  assert.equal(firstCityPlot(s,"townHall"),0);
  assert.deepEqual(resourceRates(s),{food:.15,wood:.15,stone:.08,iron:.08,gold:0});
  s.land=0;
  build(s,"hut");
  assert.ok(startBuilding(s,"farm",s.lastTickAt));
  advanceCivilisation(s,s.construction.finishesAt);
  assert.equal(s.buildings.farm,1);
  assert.equal(s.land,0);
});
test("Academy requires a building, spends resources, replaces Tech Points, and saves time-based work",()=>{
  const s=make({techPoints:4000});
  assert.equal(s.techPoints,0);
  assert.equal(canResearch(s,"agriculture"),false);
  build(s,"townHall",0);
  build(s,"school");
  assert.ok(canResearch(s,"agriculture"));
  assert.equal(canResearch(s,"landManagement"),false);
  assert.equal(techPointRate(s),0);
  const q=researchQuote(s,"agriculture"), gold=s.resources.gold;
  assert.ok(startResearch(s,"agriculture",s.lastTickAt));
  assert.equal(s.resources.gold,gold-q.costs.gold);
  const t=restoreCivilisation(save(s),s.lastTickAt);
  assert.equal(t.research.id,"agriculture");
  advanceCivilisation(t,t.research.finishesAt);
  assert.equal(t.techLevels.agriculture,1);
});
test("housing tiers require real building levels and build progressively slower",()=>{
  const s=make({buildings:{townHall:5,storehouse:60,quarry:1,workshop:1},fieldLevels:{quarry:{0:2}}});
  assert.match(cityBuildQuote(s,nextCityPlot(s),"house").reason,/Hut/);
  build(s,"hut");
  const house=build(s,"house");
  build(s,"house",house);
  const large=build(s,"bigHouse");
  build(s,"bigHouse",large);
  const mansion=build(s,"mansion");
  build(s,"mansion",mansion);
  build(s,"mansion",mansion);
  assert.match(cityBuildQuote(s,nextCityPlot(s),"castle").reason,/Walls 3/);
  const walls=build(s,"walls",CITY_WALL_INDEX);
  build(s,"walls",walls);build(s,"walls",walls);
  const levels=["house","bigHouse","mansion","castle"].map(id=>cityBuildQuote(s,nextCityPlot(s),id).seconds);
  assert.deepEqual(levels,[15,60,150,600]);
  const castle=build(s,"castle");
  const restored=restoreCivilisation(save(s),s.lastTickAt);
  assert.equal(cityPlot(restored,castle).id,"castle");
  assert.equal(populationLimit(s),populationLimit(restored));
  assert.ok(populationLimit(s)>=100);
});
test("dungeons still resolve and deliver loot, but never grant land in the new economy",()=>{
  const s=make({buildings:{rallyStation:1,storehouse:60},troops:{warrior:10}});
  assert.ok(dispatchDungeon(s,1,{warrior:10},at));
  advanceCivilisation(s,at+120000);
  assert.ok(s.expeditions.lastBattle.won);
  assert.ok(s.expeditions.lastBattle.loot.food>0);
  assert.equal(s.expeditions.lastBattle.land,0);
  assert.equal(s.acquiredLand,0);
});

test("city quotes expose each build blocker even while the queue is busy",()=>{
  const s=restoreCivilisation(null,1000,{upgradeAcademy:true});
  Object.assign(s.resources,{wood:14,stone:3,iron:0});
  const pre=cityBuildQuote(s,2,"castle");
  assert.equal(pre.allowed,false);
  assert.match(pre.requirements.join(" "),/Town Hall 5, Mansion 3 and Walls 3/);
  assert.match(pre.requirements.join(" "),/Need 346 more wood, 287 more stone, 90 more iron/);
  assert.deepEqual(cityBuildQuote(s,1,"hut").requirements,[]);
  assert.ok(startCityBuilding(s,1,"hut",1000));
  assert.match(cityBuildQuote(s,2,"house").requirements.join(" "),/Build a Hut first.*Finish the current construction/);
  advanceCivilisation(s,4000);
  const after=cityBuildQuote(s,2,"house");
  assert.equal(after.allowed,false);
  assert.doesNotMatch(after.requirements.join(" "),/Hut first|current construction/);
  assert.match(after.requirements.join(" "),/more wood/);
});

test("perimeter walls do not consume a plot and existing wall orders migrate without moving a Hut",()=>{
 const s=make({buildings:{storehouse:60,quarry:1,workshop:1},fieldLevels:{quarry:{0:2}}});
 assert.equal(cityBuildQuote(s,nextCityPlot(s),"walls"),null);
 assert.equal(cityBuildQuote(s,CITY_WALL_INDEX,"hut"),null);
 build(s,"walls",CITY_WALL_INDEX);
 assert.equal(cityPlot(s,CITY_WALL_INDEX).level,1);
 assert.equal(Object.values(s.city.lots).some(x=>x.id==="walls"),false);
 const old=make({huts:1,city:{base:{townHall:1,walls:1},lots:{2:{id:"hut",level:1}},levels:{walls:2}},
   construction:{id:"walls",plot:1,finishesAt:at+5000}});
 assert.equal(cityPlot(old,2).id,"hut");
 assert.equal(cityPlot(old,1).id,undefined);
 assert.equal(old.construction.plot,CITY_WALL_INDEX);
 assert.equal(cityPlot(old,CITY_WALL_INDEX).level,2);
 advanceCivilisation(old,old.construction.finishesAt);
 assert.equal(cityPlot(old,CITY_WALL_INDEX).level,3);
 build(old,"hut",1);
 const reloaded=restoreCivilisation(save(old),old.lastTickAt);
 assert.equal(cityPlot(reloaded,1).id,"hut");
 assert.equal(cityPlot(reloaded,2).id,"hut");
 assert.equal(cityPlot(reloaded,CITY_WALL_INDEX).level,3);
});

test("classic Walls and Town Hall gates are checked for the exact target level",()=>{
 const fresh=make({buildings:{townHall:2,storehouse:60,quarry:2}});
 assert.deepEqual(hallRequirements(fresh),["Walls level 1"]);
 assert.match(cityBuildQuote(fresh,CITY_WALL_INDEX,"walls").reason,/Quarry level 2 and Workshop level 1/);
 fresh.fieldLevels.quarry={0:2};
 assert.deepEqual(cityBuildQuote(fresh,CITY_WALL_INDEX,"walls").requirements,["Requires Workshop level 1."]);
 fresh.buildings.workshop=1;
 build(fresh,"walls",CITY_WALL_INDEX);
 assert.deepEqual(hallRequirements(fresh),[]);
 fresh.buildings.townHall=3;
 assert.deepEqual(hallRequirements(fresh),["Walls level 2"]);
 fresh.buildings.townHall=4;
 assert.deepEqual(hallRequirements(fresh),[]);
 fresh.buildings.townHall=9;
 assert.match(hallRequirements(fresh)[0],/Builder’s Script/);
 assert.deepEqual(hallRequirements(fresh,1),[]);
});

test("Barracks and Feasting Hall keep their classic prerequisites, even when affordable",()=>{
 const s=make({buildings:{storehouse:30}});
 assert.match(cityBuildQuote(s,nextCityPlot(s),"barracks").reason,/Rally Station level 1/);
 assert.match(cityBuildQuote(s,nextCityPlot(s),"feastingHall").reason,/Inn level 1/);
 build(s,"rallyStation");
 assert.ok(cityBuildQuote(s,nextCityPlot(s),"barracks").allowed);
 build(s,"tavern");
 const hall=build(s,"feastingHall");
 assert.equal(cityPlot(s,hall).level,1);
 assert.ok(cityBuildQuote(s,hall,"feastingHall").allowed);
});

test("Relief Station requires a local Stable and completed Horseback Riding",()=>{
 const s=make({buildings:{townHall:2,storehouse:30}});
 const quote=()=>cityBuildQuote(s,nextCityPlot(s),"reliefStation");
 assert.match(quote().reason,/Stable level 1 and Horseback Riding level 1/);
 s.techLevels.horsebackRiding=1;
 assert.match(quote().reason,/Stable level 1/);
 s.techLevels.horsebackRiding=0;
 build(s,"forge");build(s,"stable");
 assert.match(quote().reason,/Horseback Riding level 1/);
 const resources={...s.resources};
 assert.equal(startCityBuilding(s,nextCityPlot(s),"reliefStation",s.lastTickAt),false);
 assert.deepEqual(s.resources,resources);
 assert.equal(s.construction,null);
 s.techLevels.horsebackRiding=1;
 const relief=build(s,"reliefStation");
 assert.ok(cityBuildQuote(s,relief,"reliefStation").allowed);
});

test("level 10 Walls and fields require a script, while new housing keeps its own rules",()=>{
 const s=make({buildings:{townHall:9,storehouse:60,quarry:1,workshop:1,farm:1},fieldLevels:{quarry:{0:2},farm:{0:9}},
   city:{base:{townHall:1},levels:{walls:9}}});
 assert.equal(cityBuildQuote(s,CITY_WALL_INDEX,"walls").scriptCost,1);
 assert.match(cityBuildQuote(s,CITY_WALL_INDEX,"walls").reason,/Builder’s Script/);
 assert.equal(cityBuildQuote(s,CITY_WALL_INDEX,"walls",{scripts:1}).requirements.some(x=>x.includes("Builder’s Script")),false);
 assert.equal(startFieldUpgrade(s,"farm",0,s.lastTickAt),false);
 assert.ok(startFieldUpgrade(s,"farm",0,s.lastTickAt,null,{scripts:1}));
 advanceCivilisation(s,s.construction.finishesAt);
 assert.equal(fieldLevel(s,"farm",0),10);
 assert.match(cityBuildQuote(s,nextCityPlot(s),"mansion").reason,/Big House 2/);
});

test("civic buildings are unique but existing duplicates and upgrades are preserved",()=>{
 const s=make({buildings:{school:2,storehouse:2,tavern:1}});
 for(const [id,index] of [["school",firstCityPlot(s,"school")],["tavern",firstCityPlot(s,"tavern")]]){
   const next=nextCityPlot(s);
   assert.match(cityBuildQuote(s,next,id).reason,/One per city/);
   assert.equal(cityBuildQuote(s,next,id).alreadyBuilt,true);
   assert.notEqual(cityBuildQuote(s,index,id).alreadyBuilt,true);
   const wood=s.resources.wood;
   assert.equal(startCityBuilding(s,next,id,s.lastTickAt),false);
   assert.equal(s.resources.wood,wood);
   build(s,id,index);
   assert.equal(cityPlot(s,index).level,2);
 }
 assert.equal(restoreCivilisation(save(s),s.lastTickAt).buildings.school,2);
 assert.equal(cityBuildQuote(s,nextCityPlot(s),"storehouse").allowed,true);
 assert.equal(cityBuildQuote(s,nextCityPlot(s),"hut").allowed,true);
 for(const id of ["storehouse","barracks","hut","house","embassy"])assert.notEqual(cityBuildQuote(s,nextCityPlot(s),id).alreadyBuilt,true);
});

test("available plots can hold more than ten Barracks, including active queues after reload",()=>{
 const s=make({buildings:{storehouse:1,rallyStation:1},population:20,huts:20});
 for(let slot=1;slot<=11;slot++){
   Object.assign(s.resources,rich);
   build(s,"barracks",nextCityPlot(s));
 }
 assert.equal(s.city.barracks.length,11);
 Object.assign(s.resources,rich);
 assert.equal(startTraining(s,"warrior",1,"11",s.lastTickAt),true);
 const loaded=restoreCivilisation(save(s),s.lastTickAt);
 assert.equal(loaded.city.barracks.length,11);
 assert.equal(loaded.training[11].count,1);
 advanceCivilisation(loaded,loaded.training[11].finishesAt);
 assert.equal(loaded.troops.warrior,1);
 assert.equal(cityBuildQuote(loaded,50,"barracks").allowed,false);
});

test("Academy and Embassy construction both unlock at Town Hall level 2",()=>{
 const s=make(), plot=nextCityPlot(s);
 for(const id of ["school","embassy"]){
  assert.match(cityBuildQuote(s,plot,id).reason,/Town Hall level 2/);
  assert.equal(startCityBuilding(s,plot,id,at),false);
 }
 build(s,"townHall",0);
 assert.ok(cityBuildQuote(s,plot,"school").allowed);
 assert.ok(cityBuildQuote(s,plot,"embassy").allowed);
});
