import test from "node:test";
import assert from "node:assert/strict";
import {ESSENCE_ENTRY_LIMIT as LIMIT,ESSENCE_ENTRY_INTERVAL_MS as STEP,restoreEssenceEntryBank as restore,spendEssenceEntry as spend,essenceEntryStatus as status} from "../rpg/script/essence-entry-bank.js";
const NOW=1850000000000;

test("quest completion initializes 20 entries and only spending from full starts the 30-minute clock",()=>{
 const full=restore(null,NOW);
 assert.deepEqual(full,{entries:LIMIT,refillAt:null,observedAt:NOW});
 assert.equal(status(full,NOW+100*STEP).waitMs,0);
 const {ok,bank}=spend(full,NOW+100*STEP);
 assert.ok(ok);
 assert.equal(bank.entries,LIMIT-1);
 assert.equal(bank.refillAt,NOW+101*STEP);
 assert.equal(full.entries,LIMIT);
});
test("depleted bank consumes exactly one per successful attempt and earns one right at each offline deadline",()=>{
 let bank=restore(null,NOW);
 for(let i=0;i<LIMIT;i++){const result=spend(bank,NOW);assert.ok(result.ok);bank=result.bank;}
 assert.equal(spend(bank,NOW+STEP-1).ok,false);
 assert.equal(status(bank,NOW+STEP-1).waitMs,1);
 assert.equal(restore(bank,NOW+STEP).entries,1);
 assert.equal(restore(bank,NOW+3*STEP+372).entries,3);
 const result=spend(JSON.parse(JSON.stringify(bank)),NOW+3*STEP+372);
 assert.equal(result.bank.entries,2);
 assert.equal(result.bank.refillAt,NOW+4*STEP);
});
test("long offline waits cap at 20 and do not carry over excess time",()=>{
 const {bank}=spend(null,NOW);
 assert.equal(restore(bank,NOW+95*STEP).refillAt,null);
 const spent=spend(bank,NOW+95*STEP);
 assert.equal(restore(spent.bank,NOW+95*STEP).entries,LIMIT-1);
 assert.equal(spent.bank.refillAt,NOW+96*STEP);
});
test("clock rollback cannot move deadlines earlier, duplicate grants, or grant elapsed time when catching up",()=>{
 const {bank}=spend(null,NOW);
 const half=restore(bank,NOW+STEP/2);
 const regressed=spend(half,NOW-9*STEP);
 assert.equal(regressed.bank.entries,LIMIT-2);
 assert.equal(regressed.bank.refillAt,NOW+STEP);
 assert.equal(regressed.bank.observedAt,NOW+STEP/2);
 const refilled=restore(regressed.bank,NOW+2*STEP);
 assert.equal(refilled.entries,LIMIT);
 const spent=spend(refilled,NOW-10*STEP);
 assert.equal(spent.bank.refillAt,NOW+3*STEP);
 assert.equal(restore(spent.bank,NOW+2*STEP).entries,LIMIT-1);
});
test("malformed saved entries never become a full bank",()=>{
 for(const raw of [{},[],"25",{entries:Infinity},{entries:2.5},{entries:-10},{entries:NaN},{entries:0,observedAt:NaN,refillAt:null}]){
  const b=restore(raw,NOW);assert.equal(b.entries,0);assert.equal(b.refillAt,NOW+STEP);
 }
});
