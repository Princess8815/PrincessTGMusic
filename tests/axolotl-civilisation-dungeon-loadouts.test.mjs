import test from "node:test";
import assert from "node:assert/strict";
import {createDungeonLoadouts,recentDungeonArmy} from "../script/axolotl-civilisation-dungeon-loadouts.mjs";
import {DUNGEON_TILES} from "../script/axolotl-civilisation-world-map.mjs";

function setup(){
  const data=new Map(), storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
  return {make:(scope="alice")=>createDungeonLoadouts({scope,getStorage:()=>storage}),data};
}
test("remember exact troop counts, excluding invalid or unknown fields",()=>{
  const {make}=setup();
  assert.equal(make().remember({warrior:12,archer:9,pikeman:0,unknown:10,worker:1.5,scout:"7"}),true);
  assert.deepEqual(make().read().last,{warrior:12,archer:9});
  assert.deepEqual(make("bob").read().last,{});
  assert.equal(make().remember({archer:0}),false);
  assert.deepEqual(make().read().last,{warrior:12,archer:9});
});
test("named presets persist, update by name, and remove without affecting last army",()=>{
  const {make}=setup();
  assert.equal(make().save(" Loot mix ",{warrior:2,archer:3}),null);
  assert.equal(make().save("Defense",{archer:5}),null);
  assert.equal(make().save("Loot mix",{transporter:7}),null);
  assert.equal(make().remember({warrior:2}),true);
  assert.deepEqual(make().read(),{last:{warrior:2},presets:[
    {name:"Loot mix",troops:{transporter:7}},{name:"Defense",troops:{archer:5}}
  ]});
  assert.deepEqual(make("bob").read().presets,[]);
  assert.equal(make().remove("Loot mix"),true);
  assert.deepEqual(make().read(),{last:{warrior:2},presets:[{name:"Defense",troops:{archer:5}}]});
});
test("broken storage doesn't prevent one-click refill in the current session",()=>{
  const model=createDungeonLoadouts({scope:"solo",getStorage:()=>{throw Error("Blocked");}});
  assert.equal(model.remember({warrior:4}),false);
  assert.deepEqual(model.read().last,{warrior:4});
  assert.match(model.save("Solo",{warrior:4}),/couldn't save/);
  const {make,data}=setup();
  make().remember({warrior:1});
  data.set(data.keys().next().value,"{broken");
  assert.deepEqual(make().read(),{last:{},presets:[]});
});
test("existing dungeon roster reconstructs original army, not survivors only",()=>{
  const {x,y}=DUNGEON_TILES[0], route={toX:x,toY:y};
  const battle={route,returned:{warrior:3},losses:{warrior:2,scout:4},wounded:{warrior:1}};
  assert.deepEqual(recentDungeonArmy({lastBattle:battle,march:{route,returnsAt:123,troops:{warrior:3}}}),{warrior:6,scout:4});
  assert.deepEqual(recentDungeonArmy({lastBattle:battle,march:{route,troops:{warrior:20}}}),{warrior:20});
  assert.deepEqual(recentDungeonArmy({march:{kind:"resource",troops:{warrior:20}}}),{});
});
