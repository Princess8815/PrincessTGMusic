import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,buildingQuote,grossProductionRate,populationLimit,restoreCivilisation,serializeCivilisation,startBuilding,constructionMillis} from "../script/axolotl-civilisation-core.mjs";
import {researchQuote,researchMillis,startResearch,techUnlocked} from "../script/axolotl-civilisation-tech.mjs";
import {dispatchDungeon,MARCH_MS} from "../script/axolotl-civilisation-expeditions.mjs";
import {TROOP_BY_ID,trainSeconds} from "../script/axolotl-civilisation-training.mjs";
import {assignHero,heroStats,hireHero,investHeroPoint,heroCapacity} from "../script/axolotl-civilisation-heroes.mjs";

const NOW=1000000;
const make=(extra={})=>restoreCivilisation({economyVersion:6,landCostVersion:2,techLevels:{agriculture:3,forestry:3,stoneworking:3,metallurgy:3,house:1,...extra.techLevels},buildings:{house:2,farm:3,...extra.buildings},techPoints:20000,resources:{wood:100,stone:100,food:100,gold:100},population:3,workers:{farm:3},troops:{warrior:6}},NOW);

test("existing Houses grow through two research steps and Big Houses always use one plot",()=>{
  const v=make();
  assert.equal(populationLimit(v),10);
  assert.equal(techUnlocked(v,"bigHouse"),false);
  assert.equal(startBuilding(v,"bigHouse",NOW),false);
  let time=NOW;
  for(const [research,max] of [["homeExtensions",12],["upperStories",16],["bigHouse",16]]){
    assert.ok(startResearch(v,research,time));
    time=v.research.finishesAt;
    assert.ok(advanceCivilisation(v,time));
    assert.equal(populationLimit(v),max);
  }
  assert.deepEqual(buildingQuote("bigHouse",0),{costs:{wood:55,stone:25},land:1,seconds:30});
  assert.equal(buildingQuote("bigHouse",50).land,1);
  assert.ok(startBuilding(v,"bigHouse",time));
  assert.equal(v.land,99);
  assert.equal(v.construction.finishesAt-time,30000);
  advanceCivilisation(v,time+30000);
  assert.equal(populationLimit(v),26);
});
test("resource specialization compounds on corresponding gross output rather than food upkeep",()=>{
  const base=make(), v=make({techLevels:{irrigation:1,milling:2,stoneDressing:1,oreRefining:2}});
  assert.equal(grossProductionRate(base,"food"),4.39);
  assert.equal(grossProductionRate(v,"food"),4.83);
  assert.equal(grossProductionRate(v,"wood"),0);
  assert.ok(v.techLevels.milling&&v.techLevels.stoneDressing&&v.techLevels.oreRefining);
  assert.equal(techUnlocked(make({techLevels:{forestry:2}}),"milling"),false);
});
test("Tavern recruitment charges gold once, mayor is exclusive and stats affect actual timers",()=>{
  const no=make();
  assert.equal(hireHero(no,"lotus"),false);
  const v=make({buildings:{tavern:1}});
  assert.ok(hireHero(v,"lotus"));
  assert.equal(heroStats(v,"lotus").level,3);
  assert.equal(hireHero(v,"reed"),false);
  assert.ok(startBuilding(v,"tavern",NOW));
  advanceCivilisation(v,v.construction.finishesAt);
  assert.equal(heroCapacity(v),2);
  assert.ok(hireHero(v,"reed"));assert.equal(v.resources.gold,55);
  assert.equal(hireHero(v,"lotus"),false);
  const q=buildingQuote("bigHouse",0), r=researchQuote(v,"irrigation");
  const initialTrain=trainSeconds(v,TROOP_BY_ID.warrior);
  assert.ok(assignHero(v,"lotus","mayor"));
  assert.ok(constructionMillis(v,q)<30000 && researchMillis(v,r)<r.seconds*1000 && trainSeconds(v,TROOP_BY_ID.warrior)<initialTrain);
  assert.equal(grossProductionRate(v,"food"),5.97);
  assert.ok(assignHero(v,"reed","mayor"));
  assert.equal(v.heroes.lotus.role,"idle");
  const saved=serializeCivilisation(v);
  assert.equal(saved.economyVersion,12);
  assert.deepEqual(restoreCivilisation(saved,NOW).heroes,v.heroes);
  const armySave=serializeCivilisation(make());
  assert.equal(armySave.economyVersion,6);
  assert.ok(!("heroes" in armySave) && !("bigHouse" in armySave.buildings) && !("irrigation" in armySave.techLevels));
});
test("an expedition locks its commander and awards XP/levels exactly once after restoring offline",()=>{
  const v=make({buildings:{tavern:1,rallyStation:1}});
  assert.ok(hireHero(v,"reed"));
  assert.ok(assignHero(v,"reed","mayor"));
  assert.equal(dispatchDungeon(v,1,{warrior:6},NOW,"reed"),false);
  assert.ok(assignHero(v,"reed","idle"));
  assert.ok(dispatchDungeon(v,1,{warrior:6},NOW,"reed"));
  assert.equal(assignHero(v,"reed","mayor"),false);
  const s=restoreCivilisation(serializeCivilisation(v),NOW+MARCH_MS);
  assert.equal(s.expeditions.march.hero,"reed");
  advanceCivilisation(s,NOW+MARCH_MS);
  assert.equal(s.expeditions.lastBattle.won,true);
  assert.equal(s.expeditions.lastBattle.heroXp,49);
  assert.equal(heroStats(s,"reed").level,2);
  assert.equal(heroStats(s,"reed").attack,34);
  assert.equal(heroStats(s,"reed").unspent,1);
  advanceCivilisation(s,NOW+MARCH_MS+5000);
  assert.equal(s.heroes.reed.xp,49);
  assert.equal(assignHero(s,"reed","mayor"),false);
  advanceCivilisation(s,NOW+2*MARCH_MS);
  assert.ok(investHeroPoint(s,"reed","attack"));
  assert.equal(heroStats(s,"reed").attack,35);
  assert.ok(assignHero(s,"reed","mayor"));
});
test("invalid housing and commander assignments are repaired without altering old saves",()=>{
  const v=restoreCivilisation({economyVersion:5,buildings:{bigHouse:10,tavern:1},techLevels:{bigHouse:1},heroes:{reed:{xp:0,role:"mayor"},lotus:{xp:999999,role:"mayor"}}},NOW);
  assert.equal(v.buildings.bigHouse,0);
  assert.equal(v.heroes.reed.role,"mayor"); assert.equal(v.heroes.lotus.role,"idle");
  const old=serializeCivilisation(restoreCivilisation(null,NOW));
  assert.equal(old.economyVersion,5);assert.ok(!("heroes" in old));assert.ok(!("bigHouse" in old.buildings));
});

test("the serving mayor earns construction and research XP exactly once including after reload",()=>{
  const v=make({buildings:{tavern:1}});
  assert.ok(hireHero(v,"reed"));assert.ok(assignHero(v,"reed","mayor"));
  assert.ok(startBuilding(v,"hut",NOW));
  assert.ok(startResearch(v,"irrigation",NOW));
  const end=Math.max(v.research.finishesAt,v.construction.finishesAt);
  const r=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(v))),end);
  advanceCivilisation(r,end);
  assert.equal(r.heroes.reed.xp,24);
  advanceCivilisation(r,end+10000);
  assert.equal(r.heroes.reed.xp,24);
});
