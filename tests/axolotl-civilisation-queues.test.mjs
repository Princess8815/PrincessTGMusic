import test from "node:test";
import assert from "node:assert/strict";
import {cityQueueRows} from "../script/axolotl-civilisation-queues.mjs";

test("city queue shows live work, target levels, and outbound versus return time",()=>{
 const state={construction:{id:"farm",field:0,finishesAt:3000},fieldLevels:{farm:{0:3}},buildings:{farm:1,rallyStation:2},
   research:{id:"agriculture",finishesAt:6000},techLevels:{agriculture:2},
   expeditions:{march:{level:1,troops:{warrior:4},wounded:{warrior:2},arrivesAt:7000}},troops:{warrior:23}};
 const [building,research,march]=cityQueueRows(state,1000);
 assert.deepEqual(building,{kind:"building",label:"Farm",detail:"Upgrading to level 4",time:"2s"});
 assert.equal(research.label,"Agriculture");assert.equal(research.detail,"Researching level 3");assert.equal(research.time,"5s");
 assert.match(march.detail,/Outbound.*4 troops.*2 wounded/);
 state.expeditions.march.returnsAt=9000;
 assert.equal(cityQueueRows(state,7000)[2].time,"2s");
 assert.match(cityQueueRows(state,7000)[2].detail,/Returning/);
});
test("idle marching counts only troops a city's Rally Station can send",()=>{
 const state={buildings:{rallyStation:2},troops:{worker:20000,warrior:17000}};
 const [building,research,march]=cityQueueRows(state,0);
 assert.ok(building.idle&&research.idle&&march.idle);
 assert.equal(march.detail,"20,000 troops ready to march");
 assert.match(march.note,/Rally Station Lv 2 · 20,000 per march · 37,000 at home/);
 state.buildings.rallyStation=0;
 assert.match(cityQueueRows(state,1)[2].detail,/Build a Rally Station/);
});
