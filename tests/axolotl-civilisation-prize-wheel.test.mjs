import test from "node:test";
import assert from "node:assert/strict";
import {WHEEL_PRIZES,WHEEL_PAID_CAP,buyWheelTicket,restorePrizeWheel,spinPrizeWheel} from "../script/axolotl-civilisation-prize-wheel.mjs";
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
  assert.equal(resumed.reward.id,"builders-script");
  assert.equal(resumed.wheel.last.id,2);
  assert.equal(spinPrizeWheel(resumed.wheel,"2027-01-01",()=>0),null);
});

test("purchasing changes in-game Gold and ticket together and free is consumed first",()=>{
  assert.equal(buyWheelTicket(null,499.99,day),null);
  const purchase=buyWheelTicket(null,1500.75,day);
  assert.equal(purchase.gold,1000.75);
  assert.equal(purchase.wheel.paid,1);
  const free=spinPrizeWheel(purchase.wheel,day,()=>.22);
  assert.equal(free.reward.id,"wood-crate");
  assert.equal(free.wheel.paid,1);
  const paid=spinPrizeWheel(free.wheel,day,()=>.98);
  assert.equal(paid.wheel.paid,0);
  assert.equal(paid.wheel.last.ticket,"paid");
  assert.equal(paid.reward.id,"rose-medal");
  assert.equal(buyWheelTicket({day,paid:WHEEL_PAID_CAP},10000,day),null);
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
  assert.equal(total,1000);
  assert.equal(WHEEL_PRIZES.at(-1).odds,.005);
  assert.equal(restorePrizeWheel({day:"2026-02-31",paid:-1,last:{id:0}},null).day,null);
  for(const invalid of [-1,1,NaN,Infinity])assert.equal(spinPrizeWheel(null,day,()=>invalid),null);
});
