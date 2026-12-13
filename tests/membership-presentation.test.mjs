import test from "node:test";
import assert from "node:assert/strict";
import {currentTier,promotionEligible,tierOffers,defaultTierCopy,readTierCopy,validateTierCopy,TIER_PERKS} from "../script/membership-presentation.mjs";
import {membershipPack} from "../script/membership-tiers.mjs";
const now=Date.UTC(2026,11,13),d=86400000,member={uid:"player",ready:true,active:true};
test("the current grant drives perks and promo, not a future headline tier",()=>{
 const state={...member,tier:"marina",expiresAt:now+6*d,legacyUntil:now+d,creditGrants:JSON.stringify([{id:"paid",tier:"marina",start:now+d,end:now+6*d,periods:1}])};
 assert.equal(currentTier(state,now),"flowey");
 assert.equal(promotionEligible(state,now),true);
 assert.equal(currentTier(state,now+d),"marina");
 assert.equal(promotionEligible(state,now+d),false);
 assert.equal(currentTier(state,now+6*d),"bubbles");
 assert.equal(currentTier({...state,active:false},now+d),"bubbles");
 assert.equal(promotionEligible({...state,active:false},now),false);
 assert.equal(currentTier({...state,staff:true,override:"free"},now+d),"bubbles");
 assert.equal(currentTier({...member,expiresAt:now+d},now),"flowey");
});
test("unverified session does not show a promo or obtain a tier",()=>{
 assert.equal(currentTier({...member,ready:false,tier:"marina"},now),"bubbles");
 assert.equal(promotionEligible({...member,uid:null},now),false);
 assert.equal(promotionEligible({...member,tier:"aqualily",expiresAt:now+d},now),false);
});
test("annual offers only link to exact enabled catalog entries",()=>{
 const annual=membershipPack("flowey",true);
 assert.deepEqual(tierOffers("flowey",[annual]).map(o=>o.available),[false,true]);
 assert.deepEqual(tierOffers("flowey",[{...annual,priceCents:50}]).map(o=>o.available),[false,false]);
 assert.deepEqual(tierOffers("flowey",[{...annual,active:false}]).map(o=>o.available),[false,false]);
 assert.deepEqual(tierOffers("bubbles",[annual]),[]);
});
test("editable copy never replaces price, entitlements or future status",()=>{
 assert.equal(readTierCopy({bubbles:"  a cute pink axolotl  ",marina:""}).bubbles,"a cute pink axolotl");
 assert.equal(readTierCopy({marina:""}).marina,defaultTierCopy().marina);
 assert.throws(()=>validateTierCopy({...defaultTierCopy(),flowey:"  "}),/Flowey/);
 assert.throws(()=>validateTierCopy({...defaultTierCopy(),marina:"x".repeat(361)}),/Marina/);
 assert.equal(TIER_PERKS.marina.find(([s])=>s.includes("quest"))[1],true);
});

test("annual price is ten months without changing paid days or credit periods",async()=>{
 const {membershipPack}=await import("../script/membership-tiers.mjs");
 for(const [tier,total] of [["flowey",10000],["aqualily",30000],["marina",99000]]){
  const annual=membershipPack(tier,true),month=membershipPack(tier);
  assert.equal(annual.priceCents,total);assert.equal(annual.priceCents,month.priceCents*10);
  assert.equal(annual.days,365);assert.equal(annual.creditPeriods,12);
  assert.equal(tierOffers(tier,[{...annual,priceCents:month.priceCents*12}])[1].available,false);
 }
});
test("staff can select every displayed plan without changing paid membership",async()=>{
 const {STAFF_TIER_OPTIONS,effectiveMembership}=await import("../script/staff-membership-core.mjs");
 const {rewardMultiplier}=await import("../workers/cd-store/game-coin-rewards.mjs");
 const record={...member,staff:true,expiresAt:now+d,tier:"flowey"};
 const role={fields:{role:{stringValue:"admin"},status:{stringValue:"active"}}};
 for(const [plan,multiplier] of Object.entries({bubbles:1,flowey:2,aqualily:2.5,marina:5})){
  const mode=STAFF_TIER_OPTIONS[plan];
  assert.equal(currentTier({...record,override:mode},now),plan);
  assert.equal(currentTier({...record,staff:false,override:mode},now),"flowey");
  assert.equal(effectiveMembership(record.expiresAt,mode,true,now).expiresAt,record.expiresAt);
  assert.equal(rewardMultiplier(role,null,{fields:{mode:{stringValue:mode}}},now),multiplier);
 }
});
