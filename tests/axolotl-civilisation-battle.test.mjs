import assert from "node:assert/strict";
import {test} from "node:test";
import {emptyForts,FORTS,MAX_BATTLE_ROUNDS,resolveDungeonBattle} from "../script/axolotl-civilisation-battle.mjs";

test("a failed first assault can leave one of the two Warriors to fight next time",()=>{
  const attempt={attackers:{warrior:1},defenders:{warrior:2}};
  const battle=resolveDungeonBattle(attempt);
  assert.equal(battle.won,false);
  assert.equal(battle.attackers.warrior,0);
  assert.equal(battle.defenders.warrior,1);
  assert.deepEqual(resolveDungeonBattle(attempt),battle);
  assert.equal(resolveDungeonBattle({attackers:{warrior:4},defenders:battle.defenders}).won,true);
});

test("army size, unit range and military research influence combat",()=>{
  assert.equal(resolveDungeonBattle({attackers:{warrior:8},defenders:{warrior:2}}).won,true);
  assert.equal(resolveDungeonBattle({attackers:{archer:8},defenders:{warrior:8},attackerTech:{archery:3}}).won,true);
  const base={attackers:{warrior:4},defenders:{warrior:4}};
  assert.equal(resolveDungeonBattle(base).won,false);
  assert.equal(resolveDungeonBattle({...base,attackerTech:{militaryTradition:10,ironWorking:10}}).won,true);
});

test("battering rams breach stronger walls than infantry and damaged walls persist",()=>{
  const defense={defenders:{warrior:3},wallHp:15000};
  const failed=resolveDungeonBattle({...defense,attackers:{warrior:1}});
  assert.equal(failed.won,false);
  assert.ok(failed.wallHp>0 && failed.wallHp<defense.wallHp);
  const won=resolveDungeonBattle({...defense,wallHp:failed.wallHp,attackers:{batteringRam:10}});
  assert.ok(won.won);
  assert.equal(won.wallHp,0);
});

test("the five wall defenses have their classic slots and distinct behaviors",()=>{
  assert.deepEqual(Object.values(FORTS).map(f=>f.space),[1,2,3,4,5]);
  const state=resolveDungeonBattle({attackers:{warrior:1},defenders:{archer:200},wallHp:500,forts:{...emptyForts(),trap:3,abatis:3,archerTower:2}});
  assert.equal(state.forts.abatis,3);
  assert.equal(state.forts.archerTower,2);
  const mounted=resolveDungeonBattle({attackers:{cavalry:2},defenders:{warrior:5},forts:{abatis:10}});
  assert.ok(mounted.forts.abatis<10);
  const breached=resolveDungeonBattle({attackers:{catapult:25},wallHp:1500,forts:{archerTower:2}});
  assert.ok(breached.won);
  assert.equal(breached.forts.archerTower,0);
});

test("large armies are handled as stacks and battle rounds have a hard limit",()=>{
  const state=resolveDungeonBattle({attackers:{cataphract:100000},defenders:{archer:100000},wallHp:300000});
  assert.ok(state.rounds>0 && state.rounds<=MAX_BATTLE_ROUNDS);
  assert.ok(state.attackers.cataphract<=100000);
  assert.ok(state.defenders.archer<=100000);
});
