
import test from "node:test";
import assert from "node:assert/strict";
import {advanceCivilisation,restoreCivilisation,serializeCivilisation,resourceCap,gather,startBuilding,buildingQuote} from "../script/axolotl-civilisation-core.mjs";
import {DUNGEONS,dispatchDungeon,dungeonStatus,marchCapacity,startFort,lootCapacity,lootTotal,splitLoot,fortQuote,wallSpace,usedWallSpace} from "../script/axolotl-civilisation-expeditions.mjs";
import {armyFoodPerSecond} from "../script/axolotl-civilisation-training.mjs";
import {techUnlocked,landLimit,startResearch,acquireLand} from "../script/axolotl-civilisation-tech.mjs";
import {trackedDungeonCountdown} from "../script/axolotl-civilisation-expeditions-ui.mjs";
const at=1_000_000;

test("the optional Dungeon tab timer follows the chosen site only",()=>{
  const state={expeditions:{stages:{1:{clears:1}},sites:{
    s1:{resetAt:at+3_600_000,stock:{food:2}},
    s2:{readyAt:at+300_000,stock:{}},
    s3:{resetAt:at+1_000,stock:{}},
  }}};
  assert.equal(trackedDungeonCountdown(state,at,null),null);
  assert.equal(trackedDungeonCountdown(state,at,3),null);
  assert.equal(trackedDungeonCountdown(state,at,1).label,"60:00");
  assert.equal(trackedDungeonCountdown(state,at,2).label,"5:00");
  assert.equal(trackedDungeonCountdown(state,at+299_999,2).label,"0:01");
  assert.equal(trackedDungeonCountdown(state,at+300_000,2),null);
  assert.equal(trackedDungeonCountdown(state,at+300_000,1).label,"55:00");
});
const seed = opts => restoreCivilisation({
  economyVersion:6,buildings:{rallyStation:1},troops:{warrior:12},
  resources:{food:100,wood:100,stone:100,iron:100,gold:100},...opts,
},at);

test("opening dungeon has two ordinary Warriors, and a march reserves attackers for 60 seconds",()=>{
  const state=seed();
  const status=dungeonStatus(state,1,at);
  assert.deepEqual(status.troops,{warrior:2});
  assert.deepEqual(DUNGEONS[0].tech,{});
  assert.equal(status.wallHp,0);assert.equal(dungeonStatus(state,2,at).unlocked,false);
  for(const order of [{warrior:13},{warrior:1.2},{warrior:-1},{dragon:1},{}]) assert.equal(dispatchDungeon(state,1,order,at),false);
  assert.equal(dispatchDungeon(state,2,{warrior:1},at),false);
  assert.equal(dispatchDungeon(state,1,{warrior:4},at),true);
  assert.equal(state.troops.warrior,8);
  assert.equal(armyFoodPerSecond(state),36);
  assert.equal(dispatchDungeon(state,1,{warrior:4},at),false);
  advanceCivilisation(state,at+59_999);
  assert.equal(state.expeditions.lastBattle,null);
  assert.equal(state.expeditions.march.arrivesAt,at+60_000);
  advanceCivilisation(state,at+60_000);
  assert.equal(state.expeditions.lastBattle.won,true);
  assert.equal(state.expeditions.march.returnsAt,at+120_000);
  assert.equal(state.troops.warrior,8);
  assert.equal(armyFoodPerSecond(state),33);
  assert.equal(dispatchDungeon(state,2,{warrior:4},at+60_000),false);
  assert.equal(dungeonStatus(state,2,at+60_000).unlocked,true);
  advanceCivilisation(state,at+119_999);
  assert.equal(state.troops.warrior,8);
  advanceCivilisation(state,at+120_000);
  assert.equal(state.expeditions.march,null);
  assert.equal(state.troops.warrior,11);
});
test("a loss preserves enemy survivors on reload; a win grants land and over-cap loot only once",()=>{
  let state=seed();
  assert.ok(dispatchDungeon(state,1,{warrior:1},at));
  advanceCivilisation(state,at+60_000);
  assert.equal(state.expeditions.lastBattle.won,false);
  assert.equal(dungeonStatus(state,1,at+60_000).troops.warrior,1);
  assert.equal(state.acquiredLand,0);
  state=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(state))),at+60_000);
  assert.equal(dungeonStatus(state,1,at+60_000).troops.warrior,1);
  assert.ok(dispatchDungeon(state,1,{warrior:4},at+60_000));
  const arrival=at+120_000;
  advanceCivilisation(state,arrival);
  assert.equal(state.expeditions.lastBattle.won,true);
  const report=state.expeditions.lastBattle;
  assert.equal(report.land,2);
  assert.equal(state.land,100);assert.equal(state.resources.wood,100);
  assert.equal(report.capacity,lootCapacity(state,report.returned));
  assert.equal(lootTotal(report.loot),report.capacity);
  const wood=report.loot.wood;
  const home=arrival+60_000;
  state=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(state))),arrival+3000);
  assert.equal(state.expeditions.march.returnsAt,home);
  advanceCivilisation(state,home);
  assert.equal(state.land,102); assert.equal(landLimit(state),102);
  assert.equal(state.resources.wood,100+wood);
  assert.equal(resourceCap(state),100);
  assert.equal(gather(state.resources,"wood",resourceCap(state)),false);
  state=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(state))),home);
  advanceCivilisation(state,home+1_000);
  assert.equal(state.resources.wood,100+wood);
  assert.ok(startBuilding(state,"hut",home+1_000));
  assert.equal(state.resources.wood,90+wood);
  const partial=dungeonStatus(state,1,arrival+300_000);
  assert.equal(partial.ready,true);
  assert.equal(partial.resetAt,arrival+3_600_000);
  assert.equal(dungeonStatus(state,1,arrival+3_599_999).captured,true);
  assert.equal(dungeonStatus(state,1,arrival+3_600_000).troops.warrior,2);
  advanceCivilisation(state,arrival+3_600_000);
  assert.ok(dispatchDungeon(state,1,{warrior:4},arrival+3_600_000));
  advanceCivilisation(state,arrival+3_720_000);
  assert.equal(state.expeditions.lastBattle.won,true);
  assert.equal(state.resources.wood,90+wood+state.expeditions.lastBattle.loot.wood);
  assert.equal(state.land,103);assert.equal(landLimit(state),104);
  assert.equal(dungeonStatus(state,1,arrival+3_720_000).clears,2);
});
test("a march that completes offline handles loot and army losses exactly once",()=>{
  const state=seed();
  assert.ok(dispatchDungeon(state,1,{warrior:6},at));
  const snapshot=JSON.parse(JSON.stringify(serializeCivilisation(state)));
  const restored=restoreCivilisation(snapshot,at+10_800_000);
  advanceCivilisation(restored,at+10_800_000);
  assert.equal(restored.expeditions.lastBattle.at,at+60_000);
  assert.equal(restored.acquiredLand,2);
  advanceCivilisation(restored,at+10_800_000);
  assert.equal(restored.acquiredLand,2);
  assert.equal(restored.resources.wood,100+restored.expeditions.lastBattle.loot.wood);
  assert.equal(restored.expeditions.march,null);
});
test("Rally Station levels compete for all five materials and 1 plot, never exceeding level 10",()=>{
  const state=seed({buildings:{},troops:{warrior:20000}});
  const first=buildingQuote("rallyStation",0), second=buildingQuote("rallyStation",1);
  assert.deepEqual(first.costs,{wood:50,food:30,stone:35,iron:20,gold:15});
  for(const [id,amount] of Object.entries(first.costs)) assert.ok(second.costs[id]>=2*amount);
  assert.ok(second.seconds>2*first.seconds);
  assert.equal(marchCapacity(state),0);assert.equal(dispatchDungeon(state,1,{warrior:1},at),false);
  assert.ok(startBuilding(state,"rallyStation",at));
  assert.equal(state.land,99);
  advanceCivilisation(state,at+20_000);
  assert.equal(marchCapacity(state),10_000);
  assert.equal(dispatchDungeon(state,1,{warrior:10001},at+20_000),false);
  assert.equal(dispatchDungeon(state,1,{warrior:10000},at+20_000),true);
  assert.equal(second.land,0);
  assert.equal(marchCapacity(seed({buildings:{rallyStation:999}})),100_000);
});
test("Fortification tech gates buildable wall forts, reserves spaces and unlocks harder defenses",()=>{
  const state=seed({buildings:{rallyStation:1,storehouse:35},resources:{food:2500,wood:2500,stone:2500,iron:2500,gold:2500},techPoints:1000});
  assert.equal(techUnlocked(state,"fortifications"),false);
  state.techLevels.agriculture=1;state.techLevels.stoneworking=1;
  assert.ok(startResearch(state,"fortifications",at));
  advanceCivilisation(state,at+5000);
  assert.equal(wallSpace(state),550);
  assert.match(fortQuote(state,"trebuchet",1).error,/Fortification/);
  const quote=fortQuote(state,"trap",3);
  assert.equal(quote.space,3);
  assert.ok(startFort(state,"trap",3,at+5000));
  assert.equal(usedWallSpace(state),3);assert.equal(state.expeditions.forts.trap,0);
  const restored=restoreCivilisation(JSON.parse(JSON.stringify(serializeCivilisation(state))),at+5000);
  advanceCivilisation(restored,at+5000+quote.seconds*1000);
  assert.equal(restored.expeditions.forts.trap,3);
  assert.equal(restored.expeditions.fortJob,null);
  assert.equal(usedWallSpace(restored),3);
  assert.ok(DUNGEONS.slice(3).every(level=>level.wallHp>0 && level.forts.archerTower>0));
});
test("land management research and gold acquisition add the same amount to current and max land",()=>{
  const state=seed({land:67,techPoints:1000,techLevels:{agriculture:1}});
  assert.ok(startResearch(state,"landManagement",at));advanceCivilisation(state,at+5000);
  assert.equal(state.land,77);assert.equal(landLimit(state),110);
  const current=state.land,max=landLimit(state);
  assert.ok(acquireLand(state));assert.equal(state.land-current,11);assert.equal(landLimit(state)-max,11);
});

test("Logistics and transports add carrying capacity; split never exceeds capacity or stock",()=>{
  const state=seed();
  assert.equal(lootCapacity(state,{warrior:3}),60);
  state.techLevels.logistics=2;
  assert.equal(lootCapacity(state,{warrior:3,transporter:1}),6072);
  for(let cap=0;cap<=420;cap++){
    const stock=DUNGEONS[0].loot, cargo=splitLoot(stock,cap);
    assert.equal(lootTotal(cargo),Math.min(cap,lootTotal(stock)));
    for(const [id,n] of Object.entries(cargo)) assert.ok(Number.isInteger(n)&&n>0&&n<=stock[id]);
  }
});
test("report shows survivors, enemy losses and home time without delivering cargo at battle",()=>{
  const state=seed();
  assert.ok(dispatchDungeon(state,1,{warrior:6},at));
  advanceCivilisation(state,at+60000);
  const b=state.expeditions.lastBattle;
  assert.deepEqual(b.enemyBefore,{warrior:2});
  assert.deepEqual(b.enemyAfter,{});
  assert.equal(b.homeAt,at+120000);
  assert.equal(state.resources.wood,100);
  assert.equal(state.expeditions.hasPlunder,false);
  assert.equal(serializeCivilisation(state).economyVersion,12);
  advanceCivilisation(state,at+120000);
  assert.equal(state.resources.wood,100+b.loot.wood);
  assert.equal(state.expeditions.hasPlunder,true);
});
