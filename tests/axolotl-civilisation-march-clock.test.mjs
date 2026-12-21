import test from "node:test";
import assert from "node:assert/strict";
import {marchCountdown,marchTime,marchRefreshDue} from "../script/axolotl-civilisation-march-clock.mjs";
import {rallyMarchDetail} from "../script/axolotl-civilisation-rally-ui.mjs";
import {cityQueueRows,dungeonQueueMarch,incomingQueueRows} from "../script/axolotl-civilisation-queues.mjs";

test("march clocks agree at a deadline without inventing a return",()=>{
 const out={arrivesAt:62_500,troops:{warrior:15}};
 const back={...out,returnsAt:122_500};
 assert.equal(marchTime(out,1_999),"1m 1s");
 assert.equal(marchCountdown(out,2_500),"Arrives in 1m");
 assert.equal(rallyMarchDetail(out,"outgoing",62_499).eta,"Arrives in 1s");
 assert.equal(rallyMarchDetail(out,"outgoing",62_500).eta,"Resolving");
 assert.equal(cityQueueRows({},62_500,{march:out})[2].time,"Resolving");
 assert.equal(cityQueueRows({},62_500,{march:back})[2].heading,"Returning");
 assert.equal(marchCountdown(back,62_500),"Home in 1m");
 assert.equal(marchCountdown(back,122_500),"Resolving");
});

test("authoritative queues keep due waves until the server changes their phase",()=>{
 const wave={id:4,cityId:12,level:2,arrivesAt:60_000};
 assert.equal(dungeonQueueMarch(undefined,[wave],12,60_000),undefined);
 assert.equal(dungeonQueueMarch(undefined,[wave],12,60_000,{awaitServer:true}).id,4);
 assert.equal(dungeonQueueMarch(undefined,[wave],13,60_000,{awaitServer:true}),undefined);
 const warning={id:"visible",kind:"attack",arrivesAt:60_000};
 const scout={...warning,id:"hidden",kind:"scout"};
 assert.deepEqual(incomingQueueRows([warning,scout],60_000,{awaitServer:true}).map(x=>[x.id,x.time]),[["visible","Resolving"]]);
});

test("due-only refresh is bounded and cannot move paused campaigns",()=>{
 const group={outgoing:[{arrivesAt:60_000}],returning:[],incoming:[]};
 assert.equal(marchRefreshDue(group,59_999,9_000),false);
 assert.equal(marchRefreshDue(group,60_000,1_999),false);
 assert.equal(marchRefreshDue(group,60_000,2_000),true);
 assert.equal(marchRefreshDue(group,60_000,2_000,{paused:true}),false);
 assert.equal(marchRefreshDue(group,60_000,2_000,{catchingUp:true}),false);
 assert.equal(marchRefreshDue({},0,15_000),true);
});
