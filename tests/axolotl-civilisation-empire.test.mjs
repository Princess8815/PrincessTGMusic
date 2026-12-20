import test from "node:test";
import assert from "node:assert/strict";
import {restoreEmpire,cityGoal,addEmpireCity,empireTotals,dailyTaskCount,recordDaily,observeMedals,nextCitySite} from "../script/axolotl-civilisation-empire.mjs";
import {STARTER_QUESTS,nextStarterQuest,dailyQuests} from "../script/axolotl-civilisation-quests.mjs";
import {BARBARIAN_TILES,resourceTile,worldCity} from "../script/axolotl-civilisation-world-map.mjs";
import {MEDAL_TIERS,grantMedal,medalDropLevels,medalDropTier} from "../script/axolotl-civilisation-medals.mjs";

test("founding requires both Prestige and consumable medals, and eligibility rises indefinitely",()=>{
 const realm=restoreEmpire({medals:8});
 const original={city:{plan:{hall:3,roads:[7,9]}},prestige:800,buildings:{townHall:6}};
 assert.deepEqual(cityGoal(1),{prestige:100,medals:2,medalTier:"cross"});
 assert.equal(addEmpireCity(realm,{}, {prestige:99}),null);
 assert.equal(addEmpireCity(restoreEmpire(),{}, {prestige:100}),null);
 const city2=addEmpireCity(realm,{prestige:0,buildings:{townHall:1}},empireTotals(realm,original,original));
 assert.equal(city2.id,2);
 assert.equal(realm.medals.cross,6);
 assert.equal(addEmpireCity(realm,{}, {prestige:800}),null,"Cross Medals cannot pay the Rose Medal requirement");
 assert.equal(cityGoal(2).medalTier,"rose");
 assert.equal(realm.active,2);
 assert.equal(resourceTile(...Object.values(worldCity(city2))).type,"plains");
 assert.deepEqual(empireTotals(realm,city2.state,original),{prestige:800,townHall:6});
 assert.deepEqual(original.city.plan,{hall:3,roads:[7,9]});
 assert.notDeepEqual(nextCitySite(realm),{x:city2.x,y:city2.y,region:city2.region});
 for(let i=1;i<30;i++){assert.ok(cityGoal(i+1).prestige>cityGoal(i).prestige);assert.ok(cityGoal(i+1).medals>cityGoal(i).medals);}
 assert.deepEqual(restoreEmpire(JSON.parse(JSON.stringify(realm))),realm);
});
test("starter quest medals and Prestige qualify a player for City 2 without a random drop",()=>{
 const stages=STARTER_QUESTS.slice(0,-1);
 assert.equal(stages.reduce((total,q)=>total+(q.medals??0),0),cityGoal(1).medals);
 assert.ok(stages.reduce((total,q)=>total+q.prestige,0)>=cityGoal(1).prestige);
});
test("daily task count uses the highest Town Hall and resets at local midnight",()=>{
 const realm=restoreEmpire();
 const am=new Date(2026,11,20,23,59).getTime(), next=new Date(2026,11,21,0,0).getTime();
 assert.deepEqual(Array.from({length:10},(_,i)=>dailyTaskCount(i+1)),[1,2,2,3,3,4,4,5,5,6]);
 assert.equal(dailyQuests(10).length,6);
 assert.ok(recordDaily(realm,{build:1},am));
 realm.daily.claims.push("build");
 assert.equal(recordDaily(realm,{},am),false);
 assert.deepEqual(realm.daily.claims,["build"]);
 assert.ok(recordDaily(realm,{train:1},next));
 assert.equal(realm.daily.counts.build,0);
 assert.equal(realm.daily.counts.train,1);
 assert.deepEqual(realm.daily.claims,[]);
});
test("medals roll rarely and once per completed eligible expedition, never a dungeon or empty gather",()=>{
 const realm=restoreEmpire(), target=BARBARIAN_TILES[0], at=10_000;
 let won=0, gathered=0;
 for(let i=1;i<=1000;i++){
  const t=at+i*2;
  const battle={at:t,homeAt:t+1,route:{toX:target.x,toY:target.y},won:true,rounds:2};
  const place={at:t,completedAt:t+1,route:{toX:80,toY:82},loot:{wood:30},level:1};
  assert.equal(observeMedals(realm,{expeditions:{lastBattle:battle}},t).found,0);
  won+=observeMedals(realm,{expeditions:{lastBattle:battle}},t+1).found;
  gathered+=observeMedals(realm,{expeditions:{lastResource:place}},t+1).found;
  assert.equal(observeMedals(realm,{expeditions:{lastResource:place,lastBattle:battle}},t+1).found,0);
 }
 assert.ok(won>25&&won<100);assert.ok(gathered>2&&gathered<35);assert.equal(Object.values(realm.medals).reduce((a,b)=>a+b,0),won+gathered);
 const t=at+3001;
 assert.equal(observeMedals(realm,{expeditions:{lastBattle:{at:t,homeAt:t+1,route:{toX:86,toY:85},won:true,rounds:2},
 lastResource:{at:t,completedAt:t+1,loot:{wood:0}}}},t+1).found,0);
});

import {restoreCivilisation,startBuilding,startCityBuilding,startFieldUpgrade,startTraining,advanceCivilisation,resourceCap} from "../script/axolotl-civilisation-core.mjs";
import {startResearch} from "../script/axolotl-civilisation-tech.mjs";
import {setFieldProduction} from "../script/axolotl-civilisation-fields.mjs";
import {addPrestige} from "../script/axolotl-civilisation-prestige.mjs";

test("a brand-new city can finish the founder chain with ordinary builds, research, training and rewards",()=>{
 let now=1000;
 const s=restoreCivilisation(null,now,{upgradeAcademy:true,classicResources:true}),empire=restoreEmpire();
 const build=(id,plot)=>{
   assert.ok(plot===undefined?startBuilding(s,id,now):startCityBuilding(s,plot,id,now),id);
   now=s.construction.finishesAt+1000;advanceCivilisation(s,now);
 };
 const starters=STARTER_QUESTS.slice(0,-1);
 const steps=[
  ()=>build("hut",1),()=>build("farm"),()=>{now+=61_000;advanceCivilisation(s,now);},()=>build("woodcutter"),
  ()=>build("quarry"),()=>build("ironMine"),()=>build("storehouse",2),()=>build("townHall",0),()=>build("school",3),
  ()=>{assert.ok(startResearch(s,"agriculture",now));now=s.research.finishesAt+1000;advanceCivilisation(s,now);},
  ()=>build("rallyStation",4),()=>build("barracks",5),
  ()=>{for(const id of ["food","wood","stone","iron"])setFieldProduction(s,id,0);assert.ok(startTraining(s,"warrior",1,"1",now));now=s.training[1].finishesAt+1000;advanceCivilisation(s,now);},
  ()=>{assert.ok(startFieldUpgrade(s,"farm",0,now));now=s.construction.finishesAt+1000;advanceCivilisation(s,now);},
 ];
 for(const [i,step] of steps.entries()){
   step();
   const q=starters[i];assert.equal(Boolean(q.done(s,empire)),true,q.id);
   addPrestige(s,q.prestige);if(q.medals)grantMedal(empire,q.medalTier,q.medals);
   for(const [id,n] of Object.entries(q.resources))s.resources[id]+=n;
 }
 assert.ok(addEmpireCity(empire,{buildings:{townHall:1}},empireTotals(empire,s,s)));
 assert.equal(empire.medals.cross,0);
});

test("classic tiers migrate existing balances, map to sites, and keep Nation costs rising",()=>{
 const tiers=["cross","rose","lion","honor","courage","wisdom","freedom","justice","nation"];
 assert.deepEqual(MEDAL_TIERS,tiers);
 assert.deepEqual(tiers.map((_,i)=>cityGoal(i+1).medalTier),tiers);
 const migrated=restoreEmpire({medals:4}).medals;
 assert.equal(migrated.cross,4);assert.equal(migrated.nation,0);
 assert.equal(medalDropTier(1,9999),"cross");
 assert.equal(medalDropTier(10,0),"nation");
 assert.equal(medalDropTier(10,9999),"justice");
 assert.ok(tiers.every(id=>medalDropLevels(id).length>0));
 assert.equal(cityGoal(10).medalTier,"nation");
 assert.ok(cityGoal(10).medals>cityGoal(9).medals);
 assert.equal(restoreEmpire({medals:{cross:3,rose:7,unknown:9}}).medals.rose,7);
});

test("existing starters past the Academy do not get sent back to the added Town Hall step",()=>{
 const before=STARTER_QUESTS.slice(0,STARTER_QUESTS.findIndex(q=>q.id==="first-hall-upgrade")).map(q=>q.id);
 assert.equal(nextStarterQuest(before).id,"first-hall-upgrade");
 assert.equal(nextStarterQuest([...before,"first-academy"]).id,"first-research");
 assert.equal(nextStarterQuest([...before,"first-hall-upgrade"]).id,"first-academy");
});
