import test from "node:test";
import assert from "node:assert/strict";
import {cityQueueRows,queueTiming,queueFillPercent,placeRail} from "../script/axolotl-civilisation-queues.mjs";

test("city queue shows live work, target levels, and outbound versus return time",()=>{
 const state={construction:{id:"farm",field:0,finishesAt:3000},fieldLevels:{farm:{0:3}},buildings:{farm:1,rallyStation:2},
   research:{id:"agriculture",finishesAt:6000},techLevels:{agriculture:2},
   expeditions:{march:{level:1,troops:{warrior:4},wounded:{warrior:2},arrivesAt:7000}},troops:{warrior:23}};
 const [building,research,march]=cityQueueRows(state,1000);
 assert.deepEqual(building,{kind:"building",label:"Farm",detail:"Upgrading Farm to Lv 4",target:4,direction:"up",time:"2s"});
 assert.equal(research.label,"Agriculture");assert.equal(research.detail,"Researching Agriculture to Lv 3");assert.equal(research.direction,"up");assert.equal(research.time,"5s");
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

test("city queue describes placement, special lots, and the exact teardown destination",()=>{
 const state={construction:{id:"hut",plot:4,finishesAt:2000},city:{lots:{},levels:{},base:{}},buildings:{}};
 const row=()=>cityQueueRows(state,0)[0];
 assert.equal(row().detail,"Building Hut to Lv 1");
 assert.equal(row().direction,"up");
 assert.equal(row().target,1);
 state.city.lots[4]={id:"hut",level:3};
 assert.equal(row().detail,"Upgrading Hut to Lv 4");
 state.construction={...state.construction,downgrade:true,level:3};
 assert.equal(row().detail,"Downgrading Hut to Lv 2");
 assert.equal(row().target,2);
 assert.equal(row().direction,"down");
 state.construction={id:"farm",field:0,downgrade:true,level:1,finishesAt:2000};
 assert.equal(row().detail,"Removing Farm");
 assert.equal(row().target,0);
 assert.equal(row().direction,"down");
});
test("research queue respects its saved target level even if the shared level is higher",()=>{
 const state={research:{id:"agriculture",targetLevel:3,finishesAt:3000},techLevels:{agriculture:5}};
 assert.equal(cityQueueRows(state,1000)[1].detail,"Researching Agriculture to Lv 3");
 assert.equal(cityQueueRows(state,1000)[1].target,3);
});
test("fixed Town Hall slot targets the next level in old and new city saves",()=>{
 const state={construction:{id:"townHall",plot:0,finishesAt:2000},city:{lots:{},base:{}},buildings:{townHall:1}};
 assert.equal(cityQueueRows(state,0)[0].target,2);
 state.city.base.townHall=1;
 state.buildings.townHall=5;
 assert.equal(cityQueueRows(state,0)[0].target,6);
});
