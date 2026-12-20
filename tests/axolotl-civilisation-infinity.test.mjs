import test from "node:test";
import assert from "node:assert/strict";
import {infinityWeek,infinityResetAt,infinityGarrison,infinityFloorLoot,resolveInfinityWave} from "../script/axolotl-civilisation-infinity.mjs";
import {TROOP_BY_ID,troopCosts} from "../script/axolotl-civilisation-training.mjs";

test("weeks start on UTC Monday and roll over at the exact boundary",()=>{
  const m=Date.UTC(2026,11,21);
  assert.equal(infinityWeek(m-1),Date.UTC(2026,11,14));
  assert.equal(infinityWeek(m),m);
  assert.equal(infinityWeek(m+86_399_999),m);
  assert.equal(infinityResetAt(m),Date.UTC(2026,11,28));
});
test("two first-floor Warriors, gradual ramp, bounded counts at deep levels",()=>{
  assert.deepEqual(infinityGarrison(1),{warrior:2});
  assert.ok(infinityGarrison(10).warrior>infinityGarrison(6).warrior);
  assert.ok(infinityGarrison(10).warrior<80);
  assert.ok(infinityGarrison(500).warrior>infinityGarrison(100).warrior);
  assert.ok(Object.values(infinityGarrison(Number.MAX_SAFE_INTEGER)).every(n=>Number.isSafeInteger(n)&&n>0));
  assert.ok(infinityFloorLoot(1).food<infinityFloorLoot(10).food);
});
test("one contact uses saved survivors, pays only dead troops, and cannot pay a cleared floor twice",()=>{
  const launch={warrior:4}, defenders=infinityGarrison(1), techLevels={};
  const wave=resolveInfinityWave({level:1,troops:launch,defenders,state:{techLevels}});
  assert.equal(wave.cleared,false);
  assert.deepEqual(wave.defenders,{warrior:1});
  assert.deepEqual(wave.losses,{warrior:1});
  assert.deepEqual(wave.refund,troopCosts(TROOP_BY_ID.warrior,1,{classicHousing:true,classicResources:true}));
  assert.deepEqual(wave.loot,{});
  assert.deepEqual(defenders,{warrior:2});
  assert.deepEqual(launch,{warrior:4});
  const follow=resolveInfinityWave({level:1,troops:launch,defenders:wave.defenders,state:{techLevels}});
  assert.equal(follow.cleared,true);
  assert.deepEqual(follow.loot,infinityFloorLoot(1));
  const blocked=resolveInfinityWave({level:1,troops:launch,defenders:follow.defenders,state:{techLevels}});
  assert.equal(blocked.cleared,false);
  assert.deepEqual(blocked.loot,{});
});
test("simultaneous final defender and attacker deaths count as a clear",()=>{
  const wave=resolveInfinityWave({level:1,troops:{archer:1},defenders:{archer:1},state:{techLevels:{}}});
  assert.equal(wave.cleared,true);
  assert.deepEqual(wave.losses,{archer:1});
  assert.deepEqual(wave.returned,{});
  const empty=resolveInfinityWave({level:1,troops:{},defenders:{warrior:1}});
  assert.equal(empty.cleared,false);
  assert.deepEqual(empty.defenders,{warrior:1});
});

test("partial damage is saved between waves, even when the first hit kills nobody",()=>{
  const first=resolveInfinityWave({level:1,troops:{warrior:1}});
  assert.deepEqual(first.defenders,{warrior:2});
  assert.deepEqual(first.defenderWounds,{warrior:113});
  const next=resolveInfinityWave({level:1,troops:{warrior:1},defenders:first.defenders,defenderWounds:first.defenderWounds});
  assert.deepEqual(next.defenders,{warrior:1});
  assert.deepEqual(next.defenderWounds,{warrior:26});
});
