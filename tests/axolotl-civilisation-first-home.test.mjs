import test from "node:test";
import assert from "node:assert/strict";
import {STARTER_QUESTS,starterHomeName,starterQuestDescription,starterQuestHint} from "../script/axolotl-civilisation-quests.mjs";

const first=STARTER_QUESTS[0];

test("Solo tutorial and starter quest use House while claim ID and reward stay stable",()=>{
 const state={classicHousing:true};
 assert.equal(starterHomeName(state),"House");
 assert.equal(starterQuestDescription(first,state),"Select an empty City plot and build a House.");
 assert.equal(first.id,"first-home");
 assert.equal(first.prestige,8);
 assert.deepEqual(first.resources,{wood:20,food:15});
 assert.equal(starterQuestDescription(STARTER_QUESTS[1],state),STARTER_QUESTS[1].description);
});

test("Solo first-home accepts built Houses, not pending construction or retired housing",()=>{
 const state={classicHousing:true,construction:{id:"house",plot:3},city:{lots:{3:{pending:true}},housing:{mansion:1,castle:1}},huts:1,buildings:{bigHouse:1}};
 assert.equal(first.done(state),false);
 state.city.lots[3]={id:"house",level:1};
 assert.equal(first.done(state),true);
 assert.equal(first.done({classicHousing:true,city:{base:{house:1}}}),true);
 assert.equal(first.done({classicHousing:true,buildings:{house:1}}),true);
});

test("legacy first-home keeps Hut copy and eligibility for previously built homes",()=>{
 const state={huts:1};
 assert.equal(starterHomeName(state),"Hut");
 assert.match(starterQuestDescription(first,state),/a Hut/);
 assert.equal(first.done(state),true);
 assert.equal(first.done({city:{housing:{castle:1}}}),true);
});
test("the compact quest strip gives a short instruction for every starter quest",()=>{
 for(const quest of STARTER_QUESTS)assert.match(starterQuestHint(quest,{classicHousing:true}),/^.{1,75}\.$/);
 assert.equal(starterQuestHint(STARTER_QUESTS.find(q=>q.id==="first-wood"),{}),"Build a Sawmill in Resource Fields.");
 assert.match(starterQuestHint(STARTER_QUESTS[0],{classicHousing:true}),/House/);
 assert.match(starterQuestHint(STARTER_QUESTS[0],{}),/Hut/);
 assert.equal(starterQuestHint(null,{}),"");
});
