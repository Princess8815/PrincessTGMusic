import test from "node:test";
import assert from "node:assert/strict";
import {awardTutorialCoins,COIN_TASKS,restoreOnboarding} from "../rpg/script/willowfin-onboarding.js";
import {WillowfinTutorial} from "../rpg/script/willowfin-tutorial.js";

test("each completed gameplay task earns 50 only once across reloads",()=>{
 let coins=0;
 const g={world:{items:{coin:{}}},inventory:{count:()=>coins,capacityFor:()=>9999,add:(id,n)=>{coins+=n;return true;}}};
 let state=restoreOnboarding({stage:"till",version:2,farmActionCredit:true});
 const tutorial=Object.assign(Object.create(WillowfinTutorial.prototype),{game:g,syncPeople(){},dirty(){}});
 for(const [stage,[next]] of Object.entries(COIN_TASKS)){
  state.stage=stage;g.featureState={willowfin_first_roots:state};
  tutorial.setStage(next);
  state=restoreOnboarding(state);
  assert.equal(awardTutorialCoins(g,state,stage),false);
 }
 assert.equal(coins,Object.keys(COIN_TASKS).length*50);
 state.stage="oreReturn";g.featureState.willowfin_first_roots=state;
 tutorial.setStage("smelt");assert.equal(coins,Object.keys(COIN_TASKS).length*50);
});

test("a full pack sends the coins to the bank or home reward chest",()=>{
 const state=restoreOnboarding(null),g={world:{items:{coin:{}}},inventory:{capacityFor:()=>0},bank:{stacks:{},capacity:1}};
 assert.equal(awardTutorialCoins(g,state,"till"),true);assert.deepEqual(g.bank.stacks,{coin:50});
 g.bank.stacks={wood:1};
 assert.equal(awardTutorialCoins(g,state,"plant"),true);assert.deepEqual(g.dungeonRewards,{coin:50});
});
