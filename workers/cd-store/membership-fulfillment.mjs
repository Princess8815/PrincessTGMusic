import {membershipPack} from "../../script/membership-tiers.mjs";
import {asTime,DAY,membershipGrants,scheduledMembership} from "../../script/membership-schedule.mjs";

const stamp=n=>({timestampValue:new Date(n).toISOString()});
const asString=stringValue=>({stringValue});
export const fieldsToState=(f={})=>({
 expiresAt:f.expiresAt?.timestampValue,tier:f.tier?.stringValue,
 creditGrants:f.creditGrants?.stringValue,legacyUntil:f.legacyUntil?.timestampValue
});

export function tierProducts(taxCode){
 if(!/^txcd_\d{8}$/.test(taxCode||""))return [];
 return ["flowey","aqualily","marina"].flatMap(tier=>[false,true].map(annual=>({...membershipPack(tier,annual),taxCode})));
}

function timeline(fields,now){
 const state=fieldsToState(fields),existing=membershipGrants(state.creditGrants);
 const legacyDate=asTime(state.legacyUntil),oldExpiry=asTime(state.expiresAt);
 const legacyEnd=Number.isFinite(legacyDate)?legacyDate:
  existing?(existing[0]?.start??now):Number.isFinite(oldExpiry)?oldExpiry:now;
 return {grants:(existing??[]).filter(g=>g.end>now),legacyEnd,oldExpiry};
}

function asFields(fields,grants,legacyEnd,now){
 const end=Math.max(now,legacyEnd,...grants.map(g=>g.end)),
  state={expiresAt:end,creditGrants:grants,legacyUntil:legacyEnd};
 return {...fields,expiresAt:stamp(end),updatedAt:stamp(now),legacyUntil:stamp(legacyEnd),
  creditGrants:asString(JSON.stringify(grants)),tier:asString(scheduledMembership(state,now).tier)};
}

export function grantTrial(fields,tier,now){
 const end=now+30*DAY;
 const trial={id:"free-trial",tier,start:now,end,periods:1,trial:true};
 return asFields({...fields,trialStartedAt:stamp(now),trialEndsAt:stamp(end)},[trial],now,now);
}
export function grantPurchase(fields={},pack,id,now){
 const {grants,legacyEnd,oldExpiry}=timeline(fields,now);
 if(grants.some(g=>g.id===id))return fields;
 if(grants.length>=60)throw Object.assign(Error("Too many prepaid membership grants"),{status:409});
 // Every purchase extends the verified paid-through date. Changing tier does
 // not replace unused time or reset a current month's allowance.
 const start=Math.max(now,legacyEnd,Number.isFinite(oldExpiry)?oldExpiry:now,...grants.map(g=>g.end)),
  end=start+pack.days*DAY;
 if(!Number.isSafeInteger(end)||end>=253402300799000)throw Object.assign(Error("Membership duration limit reached"),{status:409});
 const periods=pack.creditPeriods??(pack.days===365?12:Math.ceil(pack.days/30));
 return asFields(fields,[...grants,{id,tier:pack.tier??"flowey",start,end,periods}],legacyEnd,now);
}

export function revokePurchase(fields={},id,now){
 const {grants,legacyEnd}=timeline(fields,now),refunded=grants.find(g=>g.id===id);
 if(!refunded)return null; // Pre-schedule purchases remain a manual review.
 const unused=refunded.end-Math.max(refunded.start,now);
 const kept=grants.filter(g=>g.id!==id).map(g=>g.start>=refunded.end?{...g,start:g.start-unused,end:g.end-unused}:g);
 return asFields(fields,kept,legacyEnd,now);
}

// A Stripe invoice defines the exact paid calendar interval. Never move it to
// a proposed local date. Calendar grants can't extend or replace prior prepaid time.
export function paidCalendarTerm(fields={},term,now){
 const {grants,legacyEnd}=timeline(fields,now);
 if(grants.some(g=>g.id===term.id))return null;
 const retained=grants.filter(g=>g.end>now&&!(g.trial===true&&g.start<term.end&&g.end>term.start));
 if(term.start<legacyEnd&&legacyEnd>now||retained.some(g=>g.start<term.end&&g.end>term.start)){
  throw Object.assign(Error("Paid calendar term overlaps a prior membership. Review without replacing purchased time."),{status:409});
 }
 if(term.end<=now)return null;
 if(retained.length>=60)throw Object.assign(Error("Too many membership terms"),{status:409});
 return asFields(fields,[...retained,term],Math.min(legacyEnd,term.start),now);
}
export function revokeCalendarTerm(fields={},id,now){
 const {grants,legacyEnd}=timeline(fields,now);
 const target=grants.find(g=>g.id===id&&g.subscriptionId);
 if(!target)return null;
 return asFields(fields,grants.filter(g=>g.id!==id),legacyEnd,now);
}
