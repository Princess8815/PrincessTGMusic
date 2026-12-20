import test from "node:test";
import assert from "node:assert/strict";
import {WHEEL_PRIZES,WHEEL_PAID_CAP,restorePrizeWheel,spinPrizeWheel} from "../script/axolotl-civilisation-prize-wheel.mjs";
import {ITEMS,SOLO_STORE_ITEMS} from "../script/axolotl-civilisation-shop-core.mjs";
import {awardSoloStoreItem} from "../script/axolotl-civilisation-portable-shop.mjs";
const day="2026-12-19", next="2026-12-20";

test("daily ticket consumed once, refresh restores outcome, and missed days never stack",()=>{
  const start=restorePrizeWheel(null,day);
  assert.equal(start.free,true);
  const first=spinPrizeWheel(start,day,()=>0);
  assert.equal(first.reward.id,"food-crate");
  assert.equal(first.wheel.last.ticket,"free");
  assert.equal(start.free,true);
  const saved=JSON.parse(JSON.stringify(first.wheel));
  assert.deepEqual(restorePrizeWheel(saved,day),first.wheel);
  assert.equal(spinPrizeWheel(saved,day,()=>.99),null);
  assert.equal(spinPrizeWheel(saved,"2026-12-18",()=>.99),null);
  const resumed=spinPrizeWheel(saved,"2027-01-01",()=>.9999);
  assert.ok(WHEEL_PRIZES.some(p=>p.id===resumed.reward.id));
  assert.equal(resumed.wheel.last.id,2);
  assert.equal(spinPrizeWheel(resumed.wheel,"2027-01-01",()=>0),null);
});

test("existing purchased tickets still work, and daily free tickets are consumed first",()=>{
  const free=spinPrizeWheel({day,paid:1,free:true},day,()=>0);
  assert.equal(free.wheel.paid,1);
  const paid=spinPrizeWheel(free.wheel,day,()=>.98);
  assert.equal(paid.wheel.paid,0);
  assert.equal(paid.wheel.last.ticket,"paid");
  assert.equal(restorePrizeWheel({day,paid:WHEEL_PAID_CAP+5},next).paid,WHEEL_PAID_CAP);
});

test("published odds match actual weighted wedges and invalid data cannot produce prizes",()=>{
  let onset=0;
  let total=0;
  for(const prize of WHEEL_PRIZES){
    const midpoint=onset+prize.odds/2;
    assert.equal(spinPrizeWheel(null,day,()=>midpoint).reward.id,prize.id);
    onset+=prize.odds;total+=prize.weight;
  }
  assert.ok(total>1000);
  assert.ok(Math.abs(onset-1)<1e-9);
  assert.equal(restorePrizeWheel({day:"2026-02-31",paid:-1,last:{id:0}},null).day,null);
  for(const invalid of [-1,1,NaN,Infinity])assert.equal(spinPrizeWheel(null,day,()=>invalid),null);
});

test("every active Solo store item is priced in Star Coins and exists in the same wheel prize pool",()=>{
 const awarded=new Set(WHEEL_PRIZES.flatMap(p=>p.type==="storeItem"?[p.item]:p.type==="builderScript"?["builderScript"]:[]));
 assert.deepEqual([...awarded].sort(),[...SOLO_STORE_ITEMS].sort());
 assert.ok(!awarded.has("shield"),"Multiplayer-only shields are not a Solo store item");
 const realm={};
 for(const id of SOLO_STORE_ITEMS){assert.ok(ITEMS[id].price>0);assert.equal(awardSoloStoreItem(realm,id),true,id);}
 assert.equal(realm.dynamite,1);assert.equal(realm.soloItems.wheelTicket,1);assert.equal(realm.soloItems.heroXp250,1);
});
