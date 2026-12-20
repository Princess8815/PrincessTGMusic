import test from "node:test";
import assert from "node:assert/strict";
import {cityQueueRows,queueTiming,queueFillPercent,placeRail} from "../script/axolotl-civilisation-queues.mjs";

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

test("queue fill follows elapsed time and restarts at the beginning of the return leg",()=>{
 const state={expeditions:{march:{arrivesAt:70000,route:{travelMs:60000}}}};
 let job=queueTiming(state,"march");
 assert.equal(queueFillPercent(job.exactStart,job.finish,10000),0);
 assert.equal(queueFillPercent(job.exactStart,job.finish,40000),50);
 assert.equal(queueFillPercent(job.exactStart,job.finish,70000),100);
 state.expeditions.march.returnsAt=130000;
 job=queueTiming(state,"march");
 assert.equal(queueFillPercent(job.exactStart,job.finish,70000),0);
 assert.equal(queueFillPercent(job.exactStart,job.finish,100000),50);
 assert.equal(queueFillPercent(job.exactStart,job.finish,140000),100);
});

test("city rails use their existing gutter only when the board is visible and there is room",()=>{
 const values=new Map();
 const panel={dataset:{},style:{getPropertyValue:key=>values.get(key),setProperty:(key,value)=>values.set(key,value)}};
 placeRail(panel,171.9,true);
 assert.equal(panel.dataset.placement,"strip");
 placeRail(panel,207.8,true);
 assert.equal(panel.dataset.placement,"side");
 assert.equal(values.get("--city-rail-gutter"),"207px");
 placeRail(panel,208,false);
 assert.equal(panel.dataset.placement,"strip");
});
