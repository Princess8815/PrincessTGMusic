import test from "node:test";
import assert from "node:assert/strict";
import {createCompletionRefreshGate} from "../script/axolotl-civilisation-completion-clock.mjs";
import {cityQueueRows} from "../script/axolotl-civilisation-queues.mjs";

test("new construction and research deadlines trigger exactly one immediate coalesced read",()=>{
 const gate=createCompletionRefreshGate(),state={construction:{id:"house",plot:3,finishesAt:7500},research:{id:"agriculture",finishesAt:7500}};
 const check=(at,mono,opts)=>gate.inspect(state,1,at,mono,opts);
 assert.equal(check(7499,0).ready,false);
 assert.equal(check(7500,0,{paused:true}).ready,false);
 assert.equal(check(7500,0,{catchingUp:true}).ready,false);
 assert.equal(check(7500,0,{gameOver:true}).ready,false);
 const due=check(7500,0);assert.equal(due.ready,true);assert.equal(due.due.length,2);
 gate.begin(due.due);assert.equal(check(7500,100).ready,false);
 gate.finish(due.due,2000);
 assert.equal(check(7500,2999).ready,false);assert.equal(check(7500,3000).ready,true);
 gate.begin(due.due);gate.finish(due.due,3500);
 assert.equal(check(7500,5499).ready,false);assert.equal(check(7500,5500).ready,true);
 gate.begin(due.due);gate.finish(due.due,5600);
 assert.equal(check(7500,9599).ready,false);assert.equal(check(7500,9600).ready,true);
 gate.begin(due.due);gate.finish(due.due,10000);
 assert.equal(check(7500,17999).ready,false);assert.equal(check(7500,18000).ready,true);
 gate.begin(due.due);gate.finish(due.due,18100);
 assert.equal(check(7500,26099).ready,false);assert.equal(check(7500,26100).ready,true,"retry delay caps at eight seconds");
 delete state.construction;delete state.research;
 assert.deepEqual(check(7500,30000),{due:[],ready:false});
 state.construction={id:"house",plot:3,finishesAt:8000};
 assert.equal(check(7999,30000).ready,false);assert.equal(check(8000,30000).ready,true);
});

test("city switch uses the selected city's actual jobs and never fakes completion",()=>{
 const gate=createCompletionRefreshGate(),state={construction:{id:"house",plot:3,finishesAt:7500},research:{id:"agriculture",finishesAt:7500}};
 const due=gate.inspect(state,1,7500,100);gate.begin(due.due);
 assert.equal(gate.inspect(state,2,7500,100).ready,true);
 assert.equal(cityQueueRows(state,7499,{awaitServer:true})[0].time,"1s");
 assert.equal(cityQueueRows(state,7500,{awaitServer:true})[0].time,"Confirming");
 assert.equal(cityQueueRows(state,7500,{awaitServer:true})[1].time,"Confirming");
 assert.ok(state.construction&&state.research,"no client-side completion");
});
