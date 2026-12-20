import test from "node:test";
import assert from "node:assert/strict";
import {incomingMarchIntel,marchGroups,raidLootFact} from "../script/axolotl-civilisation-expeditions-ui.mjs";

test("Observation Tower reveals no figures below 5, coarse estimates at 5–9, and exact hostile makeup at 10",()=>{
 const march={troops:{warrior:47,archer:153},support:{warrior:7}};
 const hidden=incomingMarchIntel({...march,observerLevel:4});
 assert.deepEqual(Object.keys(hidden),["strength"]);
 assert.doesNotMatch(hidden.strength,/(?:47|153|200|support|Warrior|Archer)/);
 for(const observerLevel of [5,6,7,8,9]){
  const estimate=incomingMarchIntel({...march,observerLevel});
  assert.deepEqual(estimate,{strength:"Estimated hostile troops: 100–249."});
 }
 const exact=incomingMarchIntel({...march,observerLevel:10});
 assert.match(exact.strength,/200/);
 assert.match(exact.composition,/47 Axolotl Warrior/);
 assert.match(exact.composition,/153 Axolotl Archer/);
 assert.match(exact.support,/Allied reinforcements: 7/);
 assert.doesNotMatch(exact.strength,/207/);
});

test("all supplied cities retain their marches, while covert spies don't enter Incoming",()=>{
 const outgoing=[{id:1,cityName:"North"},{id:2,cityName:"West",kind:"scout"}];
 const returning=[{id:3,cityName:"East"}];
 const realIncoming={id:4,cityName:"South",kind:"siege"};
 const grouped=marchGroups({outgoing,returning,incoming:[realIncoming,{kind:"scout"},{kind:"spy"},{kind:"attack",covert:true}]});
 assert.deepEqual(grouped,{outgoing,returning,incoming:[realIncoming]});
 assert.deepEqual(marchGroups(),{outgoing:[],returning:[],incoming:[]});
});

test("raid report facts itemize measured loot without inventing legacy resource splits",()=>{
 assert.deepEqual(raidLootFact({loot:900,lootByResource:{gold:1,wood:12,food:3,iron:0}}),
  {label:"Supplies plundered",value:"3 Food · 12 Wood · 1 Gold"});
 assert.match(raidLootFact({loot:900}).value,/900 total.*not recorded/);
 assert.equal(raidLootFact({lootByResource:{}}).value,"None");
 assert.equal(raidLootFact({}),null);
});
