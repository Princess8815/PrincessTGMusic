import test from "node:test";
import assert from "node:assert/strict";
import {infinityResultLines} from "../script/axolotl-civilisation-infinity-ui.mjs";

test("Infinity result shows persisted defenders or clear status, exact crates, and bonus",()=>{
  assert.deepEqual(infinityResultLines(null),[]);
  assert.deepEqual(infinityResultLines({level:8,cleared:false,losses:{warrior:3},refund:{wood:18}}),[
    "Floor 8 holds. Damage carries over.",
    "Troops lost: 3 Warrior",
    "Training-cost refund in a crate: 18 Wood",
  ]);
  assert.deepEqual(infinityResultLines({level:8,cleared:true,losses:{},loot:{food:1200},bonus:[{label:"Star Coins",amount:3},{label:"Builder Script",quantity:1}]}),[
    "Floor 8 cleared.",
    "Troops lost: None",
    "Floor loot in a crate: 1,200 Food",
    "Bonus: 3 Star Coins, 1 Builder Script",
  ]);
});
