import test from "node:test";
import assert from "node:assert/strict";
import {
  HERO_LOYALTY_REWARD_COOLDOWN_MS,restoreHeroLoyalty,heroLoyalty,
  recordHeroLoyaltyRecruit,heroLoyaltyRewardQuote,rewardHeroLoyalty,resolveHeroLoyaltyBattle
} from "../script/axolotl-civilisation-hero-loyalty.mjs";

const at=5_000_000,C=HERO_LOYALTY_REWARD_COOLDOWN_MS;
const city=(gold=1000)=>({resources:{gold},heroes:{reed:{role:"idle",xp:100}},expeditions:{}});
test("Inn hires and prior heroes default to 70; a persuaded captive starts at 0",()=>{
 const state=city(), records=restoreHeroLoyalty(null,state.heroes);
 assert.equal(heroLoyalty(records,"reed"),70);
 assert.equal(recordHeroLoyaltyRecruit(records,"lotus").loyalty,70);
 assert.equal(recordHeroLoyaltyRecruit(records,"captive-old-1",{captured:true}).loyalty,0);
 assert.equal(recordHeroLoyaltyRecruit(records,"constructor"),false);
 assert.deepEqual(restoreHeroLoyalty(JSON.parse(JSON.stringify(records))),records);
 assert.equal(restoreHeroLoyalty({reed:{loyalty:128,rewardedAt:-1}},state.heroes).reed.loyalty,100);
});

test("Gold Reward buys five points at 100 gold per hero level, with a per-hero cooldown",()=>{
 const state=city(), records={}; // XP 100 is level 3.
 const first=heroLoyaltyRewardQuote(state,records,"reed",at);
 assert.equal(first.goldCost,300);
 assert.equal(first.gain,5);
 assert.equal(state.resources.gold,1000);
 assert.equal(rewardHeroLoyalty(state,records,"reed",at).loyalty,75);
 assert.equal(state.resources.gold,700);
 assert.equal(rewardHeroLoyalty(state,records,"reed",at+C-1).allowed,false);
 assert.equal(state.resources.gold,700);
 assert.equal(rewardHeroLoyalty(state,records,"reed",at+C).loyalty,80);
 assert.equal(state.resources.gold,400);
});

test("Rewards cap at 100 and cannot spend when full, unavailable, away, or short of funds",()=>{
 const state=city(355.05),records=restoreHeroLoyalty({reed:{loyalty:98}},state.heroes);
 assert.equal(heroLoyaltyRewardQuote(state,records,"reed",at,{away:true}).allowed,false);
 state.expeditions.march={hero:"reed"};
 assert.equal(rewardHeroLoyalty(state,records,"reed",at).allowed,false);
 delete state.expeditions.march;
 assert.equal(rewardHeroLoyalty(state,records,"reed",at).gain,2);
 assert.equal(heroLoyalty(records,"reed"),100);
 assert.equal(state.resources.gold,55.05);
 assert.equal(rewardHeroLoyalty(state,records,"reed",at+C).allowed,false);
 records.reed.loyalty=70;
 assert.equal(rewardHeroLoyalty(state,records,"reed",at+C).allowed,false);
 assert.equal(rewardHeroLoyalty(state,records,"ink",at+C).allowed,false);
 assert.equal(heroLoyalty(records,"reed"),70);
 assert.equal(state.resources.gold,55.05);
});

test("only distinct real defeats cost loyalty; low loyalty raises risk only versus eligible captors",()=>{
 const high={reed:{loyalty:85}},low={reed:{loyalty:45}};
 assert.equal(resolveHeroLoyaltyBattle(high,"reed",{won:true,at}).changed,false);
 assert.equal(resolveHeroLoyaltyBattle(high,"reed",{won:false,at,scouting:true,canCapture:true,roll:0}).changed,false);
 assert.equal(resolveHeroLoyaltyBattle(high,"reed",{won:false,at,canCapture:true,roll:0}).loyalty,80);
 assert.equal(resolveHeroLoyaltyBattle(high,"reed",{won:false,at,canCapture:true,roll:0}).changed,false);
 const restored=restoreHeroLoyalty(JSON.parse(JSON.stringify(high)));
 assert.equal(resolveHeroLoyaltyBattle(restored,"reed",{won:false,at:at-1}).changed,false);
 assert.equal(heroLoyalty(restored,"reed"),80);
 const dungeon=resolveHeroLoyaltyBattle(low,"reed",{won:false,at,canCapture:false,roll:0});
 assert.equal(dungeon.loyalty,40);assert.equal(dungeon.captureRisk,0);
 const city=resolveHeroLoyaltyBattle(low,"reed",{won:false,at:at+1,canCapture:true,roll:0.01});
 assert.equal(city.loyalty,35);assert.equal(city.captureRisk,0.16);assert.equal(city.captured,true);
 assert.equal(resolveHeroLoyaltyBattle(low,"reed",{won:false,at:at+2,canCapture:true,roll:0}).changed,false);
 assert.equal(recordHeroLoyaltyRecruit(low,"reed",{captured:true}).loyalty,0);
});
