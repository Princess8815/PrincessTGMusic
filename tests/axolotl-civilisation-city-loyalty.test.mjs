import test from "node:test";
import assert from "node:assert/strict";
import {advanceCityLoyalty,advanceLoyalty,restoreCityLoyalty,cityTargetLoyalty,cityMaximumLoyalty,
  applyCityLoyaltyAction,cityLoyaltyQuote,applyCityRaidGrievance} from "../script/axolotl-civilisation-loyalty.mjs";

const now=1000, state=(value=80,grievance=0)=>({loyalty:{value,grievance,seconds:0},
  population:23,resources:{food:60,wood:50,stone:0,iron:0,gold:0}});
test("tax drift is exactly one point per 60 seconds toward tax subject to the grievance cap",()=>{
  const {loyalty}=state(80,10);
  assert.equal(cityMaximumLoyalty(loyalty),90);
  assert.equal(cityTargetLoyalty(loyalty,30),70);
  for(let i=0;i<59;i++)advanceCityLoyalty(loyalty,30);
  assert.deepEqual(loyalty,{value:80,grievance:10,seconds:59});
  advanceCityLoyalty(loyalty,30);
  assert.deepEqual(loyalty,{value:79,grievance:10,seconds:0});
  advanceCityLoyalty(loyalty,30,6000);
  assert.deepEqual(loyalty,{value:70,grievance:10,seconds:0});
  advanceCityLoyalty(loyalty,0,60);
  assert.equal(loyalty.value,71);
});
test("Levy grants the selected population-scaled resource and shares its 15-minute lock with Comforting",()=>{
  const city=state(), options={resource:"stone",populationLimit:35,resourceCapacity:100};
  assert.equal(cityLoyaltyQuote(city,"levy",now,options).quantity,11.5);
  assert.equal(applyCityLoyaltyAction(city,"levy",now,options).loyaltyDelta,-15);
  assert.equal(city.loyalty.value,65);
  assert.equal(city.resources.stone,11.5);
  const copy=JSON.parse(JSON.stringify(city.loyalty));
  city.loyalty=restoreCityLoyalty(copy,20,now+45000);
  assert.equal(cityLoyaltyQuote(city,"comfort",now+45000,options).waitSeconds,855);
  assert.equal(applyCityLoyaltyAction(city,"comfort",now+899999,options),null);
  assert.equal(applyCityLoyaltyAction(city,"comfort",now+900000,options).loyaltyDelta,15);
  assert.equal(city.resources.food,25);
  assert.equal(city.loyalty.value,80);
  assert.equal(applyCityLoyaltyAction(city,"levy",now+900000,options),null);
});
test("Comforting removes three grievance first, raises the ceiling, and cannot exceed it",()=>{
  const city=state(50,45), options={populationLimit:30};
  const q=applyCityLoyaltyAction(city,"comfort",now,options);
  assert.equal(q.grievanceDelta,-3);
  assert.equal(q.loyaltyDelta,8);
  assert.equal(city.loyalty.value,58);
  assert.equal(city.loyalty.grievance,42);
  assert.equal(city.resources.food,30);
  const noFood=state(35,20);noFood.resources.food=10;
  assert.equal(applyCityLoyaltyAction(noFood,"comfort",now,options),null);
  assert.equal(noFood.loyalty.grievance,20);
});
test("Levy cannot overfill storage or charge for unusable resources",()=>{
  const city=state();
  city.resources.wood=99.7;
  const grant=applyCityLoyaltyAction(city,"levy",now,{resource:"wood"});
  assert.equal(grant.quantity,.3);assert.equal(city.resources.wood,100);
  const full=state();full.resources.wood=100;
  assert.equal(applyCityLoyaltyAction(full,"levy",now,{resource:"wood"}),null);
  assert.equal(full.loyalty.value,80);
  const low=state(8);assert.equal(applyCityLoyaltyAction(low,"levy",now),null);
  assert.equal(low.loyalty.value,8);
});
test("raids clamp player loyalty immediately; legacy barbarian recovery is unaffected",()=>{
  const city=state(100);
  applyCityRaidGrievance(city.loyalty);
  assert.deepEqual(city.loyalty,{value:90,grievance:10,seconds:0});
  const saved=restoreCityLoyalty({value:99,grievance:70,nextActionAt:now+999999},0,now);
  assert.equal(saved.value,30);
  assert.equal(saved.nextActionAt,now+900000);
  const barbarian={value:95,grievance:10,seconds:0};
  advanceLoyalty(barbarian,0,60);
  assert.deepEqual(barbarian,{value:94,grievance:9,seconds:0});
});
