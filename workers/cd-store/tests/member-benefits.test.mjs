import {memberBenefits} from "../member-benefits.mjs";
import {fieldsToState,paidCalendarTerm} from "../membership-fulfillment.mjs";
import {scheduledCreditPeriod,scheduledMembership,DAY} from "../../../script/membership-schedule.mjs";
import assert from "node:assert/strict";
const db=new Map();let revision=0;
function put(name,fields){db.set(name,{name,fields,updateTime:String(++revision)});}
put("users/owner",{role:{stringValue:"owner"}});
put("users/member",{role:{stringValue:"user"}});
const api={name:p=>p,read:async p=>db.get(p),commit:async writes=>{
 for(const w of writes){const old=db.get(w.verify||w.update.name),c=w.currentDocument;if(c.exists===false?old:old?.updateTime!==c.updateTime)return false;}
 for(const w of writes) if(w.update) put(w.update.name,w.update.fields);
 return true;
}};
const now=Date.now();
const call=(action,idToken,data={})=>memberBenefits({}, {action,idToken,...data}, {now,authenticate:async(_,id)=>id,getStorage:async()=>api});
const gift={targetUid:"member",amount:42,requestId:crypto.randomUUID()};
await assert.rejects(call("grantCoins","member",gift),{status:403});
const grants=await Promise.all([call("grantCoins","owner",gift),call("grantCoins","owner",gift)]);
assert.deepEqual(grants.map(x=>x.alreadyGranted).sort(),[false,true]);
assert.equal(db.get("users/member/wallets/starCoins").fields.balance.integerValue,"42");
assert.equal((await call("trialStatus","member")).eligible,true);
await Promise.all([call("startTrial","member",{tier:"marina"}),call("startTrial","member",{tier:"marina"})]);
await call("startTrial","member",{tier:"flowey"});
const fields=db.get("memberships/member").fields;
const state=fieldsToState(fields);
assert.equal(scheduledMembership(state,now).tier,"marina");
assert.equal(scheduledMembership(state,now+30*DAY).tier,"bubbles");
assert.equal(scheduledCreditPeriod(state,now).budget,0);
const paid=fieldsToState(paidCalendarTerm(fields,{id:"paid",tier:"flowey",start:now+DAY,end:now+31*DAY,periods:1},now+DAY));
assert.equal(scheduledMembership(paid,now+DAY).tier,"flowey");
assert.ok(scheduledCreditPeriod(paid,now+DAY).budget>0);
console.log("PASS staff-only grants, concurrent retries, one trial per member, 30-day expiry, zero trial credits and paid credits");
