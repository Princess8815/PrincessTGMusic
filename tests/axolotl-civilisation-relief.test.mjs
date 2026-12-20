import assert from "node:assert/strict";
import test from "node:test";
import {ACADEMY_VERSION} from "../script/axolotl-civilisation-city-plots.mjs";
import {classicBuildGate} from "../script/axolotl-civilisation-build-requirements.mjs";
import {createSoloAi,restoreSoloAi,soloAllianceAction} from "../script/axolotl-civilisation-solo-ai.mjs";
import {advanceReliefAid,normalizeRelief,quoteReliefAid,reliefOriginMatches,reliefSpeed,reliefTargets,sendReliefAid} from "../script/axolotl-civilisation-relief.mjs";
function fixture(){
  const now=1000,ai=createSoloAi("peaceful",now);
  assert(soloAllianceAction(ai,"join",{id:"reed-pact"},{now,stats:{embassyLevel:1,prestige:999,townHall:2}}).ok);
  return {ai,now,origin:{id:1,x:16,y:16,region:1},city:{city:{levels:{reliefStation:1}},resources:{food:1200,wood:800}},relief:normalizeRelief(),targetId:"rival-1",resource:"food",amount:500};
}
test("all Relief Station levels require Stable 1 and Horseback Riding and use the classic speed bands",()=>{
  const state={economyVersion:ACADEMY_VERSION,city:{levels:{}}};
  for(const level of [1,2,4,8,10])assert(classicBuildGate(state,"reliefStation",level,1).missing.includes("Stable level 1"));
  state.city.levels.stable=1;
  assert.deepEqual(classicBuildGate(state,"reliefStation",1).missing,["Horseback Riding level 1"]);
  state.techLevels={horsebackRiding:1};
  assert.deepEqual(classicBuildGate(state,"reliefStation",1).missing,[]);
  assert.deepEqual(Array.from({length:11},(_,i)=>reliefSpeed(i)),[1,2,2,2,3,4,4,4,5,5,6]);
});
test("only real, active allied NPCs receive independent resource convoys from a built station",()=>{
  const run=fixture();
  assert.deepEqual(reliefTargets(run.ai,run.origin).map(r=>r.id),["rival-1","rival-2","rival-5"]);
  const standard=quoteReliefAid(run);
  assert.equal(run.city.resources.food,1200);
  assert.equal(standard.order.multiplier,2);
  run.city.city.levels.reliefStation=10;
  assert(quoteReliefAid(run).travelMs<standard.travelMs);
  for(const patch of [{targetId:"rival-3"},{ai:{...run.ai,playerAlliance:null}},{city:{...run.city,city:{levels:{}}}},{amount:1201},{amount:1.1},{resource:"__proto__"},{origin:{...run.origin,region:8}}]){
    assert.equal(sendReliefAid({...run,...patch}).ok,false);
    assert.equal(run.city.resources.food,1200);
  }
  const result=sendReliefAid(run);
  assert(result.ok);
  assert.equal(run.city.resources.food,700);
  assert.equal(run.relief.orders[0],result.order);
  assert(reliefOriginMatches(run.origin,result.order));
  assert(!reliefOriginMatches({...run.origin,x:17},result.order));
  assert(!reliefOriginMatches({...run.origin,region:2},result.order));
});
test("save round-trip, arrival, and rival gains happen once without changing military timers",()=>{
  const run=fixture(),{order}=sendReliefAid(run);
  const relief=normalizeRelief(JSON.parse(JSON.stringify(run.relief)));
  const ai=restoreSoloAi(JSON.parse(JSON.stringify(run.ai)),"peaceful",run.now);
  const rival=ai.rivals.find(r=>r.id===order.targetId);
  const {power,prestige,readyAt}=rival, {nextAttack,nextPlan}=ai;
  assert.deepEqual(advanceReliefAid({relief,ai,now:order.arrivesAt-1}),[]);
  const [arrived]=advanceReliefAid({relief,ai,now:order.arrivesAt});
  assert.equal(arrived.status,"delivered");
  assert.equal(rival.power,power+5);
  assert.equal(rival.prestige,prestige+10);
  assert.equal(rival.readyAt,readyAt);
  assert.equal(ai.nextAttack,nextAttack);assert.equal(ai.nextPlan,nextPlan);
  assert.deepEqual(advanceReliefAid({relief,ai,now:order.arrivesAt+10}),[]);
  assert.equal(normalizeRelief({...relief,orders:[order]}).orders.length,0);
});
test("lost alliance marks a return that persists and never reaches a rejoined or wrong recipient",()=>{
  const run=fixture(),{order}=sendReliefAid(run);
  const rival=run.ai.rivals.find(r=>r.id===order.targetId), power=rival.power;
  assert(soloAllianceAction(run.ai,"leave",{},{now:2000}).ok);
  assert.deepEqual(advanceReliefAid({...run,now:2000}),[]);
  assert.equal(run.relief.orders[0].refundPending,true);
  run.relief=normalizeRelief(JSON.parse(JSON.stringify(run.relief)));
  assert(soloAllianceAction(run.ai,"join",{id:"reed-pact"},{now:2100,stats:{embassyLevel:1,prestige:999,townHall:2}}).ok);
  assert.deepEqual(advanceReliefAid({...run,now:order.arrivesAt}),[]);
  const [returned]=advanceReliefAid({...run,now:order.arrivesAt+1,getCity:(id,o)=>id===run.origin.id&&reliefOriginMatches(run.origin,o)?run.city:null});
  assert.equal(returned.status,"refunded");
  assert.equal(rival.power,power);assert.equal(run.city.resources.food,1200);
  assert.deepEqual(advanceReliefAid({...run,now:order.arrivesAt+2,getCity:()=>run.city}),[]);
  assert.equal(run.city.resources.food,1200);
});
