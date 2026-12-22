import test from "node:test";
import assert from "node:assert/strict";
import {dungeonQueueMarch,selectedCityShipments,cityQueueRows,incomingQueueRows,queueTiming,queueFillPercent,cityRailOffset} from "../script/axolotl-civilisation-queues.mjs";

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
test("unconfirmed build submission never displays a fake countdown or target level",()=>{
 const state={buildings:{},troops:{}};
 const pendingBuild={id:"house"};
 const row=cityQueueRows(state,0,{pendingBuild})[0];
 assert.equal(row.time,"Submitting");assert.equal(row.label,"House");assert.equal(row.target,undefined);
 assert.equal(queueTiming(state,"building"),null);assert.equal(state.construction,undefined);
 assert.equal(cityQueueRows(state,0,{pendingBuild:{...pendingBuild,retry:true}})[0].time,"Confirm order");
 assert.equal(cityQueueRows(state,0)[0].idle,true);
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

test("city side panels start at the city surface and never offset above it",()=>{
 assert.equal(cityRailOffset(520,385),135);
 assert.equal(cityRailOffset(385,385),0);
 assert.equal(cityRailOffset(380,385),0);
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

test("external rival marches use the same return labels and timer",()=>{
 const state={buildings:{rallyStation:1},troops:{}};
 const march={name:"Marshwatch",troops:{warrior:9},arrivesAt:17000,travelMs:16000};
 assert.equal(cityQueueRows(state,1000,{march})[2].heading,"Marching");
 march.returnsAt=33000;
 const row=cityQueueRows(state,23000,{march})[2];
 assert.equal(row.heading,"Returning");
 assert.equal(row.label,"Marshwatch");
 assert.equal(row.time,"10s");
 assert.equal(queueTiming(state,"march",{march}).exactStart,17000);
});
test("incoming queue shows only future visible attacks and no hidden troop details",()=>{
 const rows=incomingQueueRows([
  {id:"incoming",kind:"siege",arrivesAt:17000,attackerName:"Marshwatch",cityName:"City 2",troops:{warrior:100}},
  {id:"old",kind:"raid",arrivesAt:999},
  {id:"hidden",kind:"scout",arrivesAt:45000}
 ],1000);
 assert.deepEqual(rows,[{id:"incoming",from:"Marshwatch",to:"City 2",time:"16s"}]);
});

test("Dungeon uses the next active city's Infinity wave only when the normal queue is empty",()=>{
  const early={id:1,cityId:7,level:2,arrivesAt:920,returnsAt:1000,troops:{warrior:3}};
  const late={id:2,cityId:7,level:2,arrivesAt:1200,troops:{warrior:8}};
  const elsewhere={id:3,cityId:8,level:1,arrivesAt:940};
  const old={id:4,cityId:7,level:1,arrivesAt:800};
  const ordinary={arrivesAt:1300};
  const waves=[elsewhere,old,late,early];
  assert.equal(dungeonQueueMarch(ordinary,waves,7,900),ordinary);
  assert.equal(dungeonQueueMarch(undefined,waves,6,900),undefined);
  assert.equal(dungeonQueueMarch(undefined,waves,7,1000).id,2);
  assert.deepEqual(dungeonQueueMarch(undefined,waves,7,900),{...early,name:"Infinity Dungeon floor 2",queueId:"infinity:1"});
});

test("selected city queues display outgoing and incoming friendly shipments, but returns belong only to source",()=>{
 const cities=[{uid:1,label:"City 1"},{uid:2,label:"City 2"},{uid:3,label:"City 3"}];
 const state={buildings:{rallyStation:1},troops:{worker:20}};
 const transfer={kind:"transport",origin:1,destination:2,arrivesAt:8000,route:{departedAt:0,travelMs:8000},troops:{worker:3}};
 const reinforce={kind:"reinforce",origin:3,destination:2,arrivesAt:12000,route:{departedAt:0,travelMs:12000},troops:{worker:5}};
 const transport={orders:[transfer,reinforce]};
 let orders=selectedCityShipments(transport,2,cities,1000);
 assert.equal(orders.length,2);
 assert.deepEqual(orders.map(order=>order.name),["Resource transfer from City 1","Reinforcement from City 3"]);
 let row=cityQueueRows(state,1000,{march:orders[0]})[2];
 assert.equal(row.heading,"Receiving");assert.equal(row.time,"7s");assert.equal(row.shipment,true);
 assert.equal(queueTiming(state,"march",{march:orders[0]}).exactStart,0);
 const sender=selectedCityShipments(transport,3,cities,1000)[0];
 row=cityQueueRows(state,1000,{march:sender})[2];
 assert.equal(row.heading,"Marching");assert.equal(row.label,"Reinforcement to City 2");
 assert.equal(row.time,"11s");
 transfer.returnsAt=16000;
 assert.equal(selectedCityShipments(transport,2,cities,9000).length,1);
 row=cityQueueRows(state,9000,{march:selectedCityShipments(transport,1,cities,9000)[0]})[2];
 assert.equal(row.heading,"Returning");assert.equal(row.time,"7s");
 reinforce.returnsAt=10000;reinforce.recalledAt=5000;
 assert.equal(selectedCityShipments(transport,2,cities,9000).length,0);
 assert.equal(cityQueueRows(state,9000,{march:selectedCityShipments(transport,3,cities,9000)[0]})[2].heading,"Returning");
 assert.equal(selectedCityShipments(transport,3,cities,10000).length,0);
 assert.equal(selectedCityShipments(transport,3,cities,10000,{awaitServer:true}).length,1);
 reinforce.waiting=true;assert.equal(selectedCityShipments(transport,3,cities,10000,{awaitServer:true}).length,0);
 assert.equal(incomingQueueRows([],1000).length,0,"friendly shipments never enter enemy queue");
});
