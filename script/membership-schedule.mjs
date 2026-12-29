import {meetsTier,TIERS} from "./membership-tiers.mjs";

export const DAY=86400000;
export const monthKey=now=>new Date(now).toISOString().slice(0,7);
export const asTime=value=>typeof value==="number"?value:Date.parse(value||"");
const monthIndex=d=>d.getUTCFullYear()*12+d.getUTCMonth();
// Use the original anniversary day, not the clamped result from a previous month.
export function calendarMonth(anchor,index){
 const d=new Date(anchor),target=new Date(anchor);
 target.setUTCDate(1);target.setUTCMonth(target.getUTCMonth()+index);
 const end=new Date(target);end.setUTCMonth(end.getUTCMonth()+1,0);
 target.setUTCDate(Math.min(d.getUTCDate(),end.getUTCDate()));
 return target.getTime();
}
function calendarCredit(g,now){
 const anchor=new Date(g.calendarAnchor),offset=monthIndex(new Date(g.start))-monthIndex(anchor);
 let i=0;
 while(i+1<g.periods&&calendarMonth(g.calendarAnchor,offset+i+1)<=now)i++;
 return {index:i,refreshAt:i===g.periods-1?g.end:calendarMonth(g.calendarAnchor,offset+i+1)};
}

export function membershipGrants(value){
 if(value==null)return null;
 let grants;
 try{grants=typeof value==="string"?JSON.parse(value):value;}catch{return [];}
 if(!Array.isArray(grants))return [];
 return grants.filter(g=>typeof g?.id==="string"&&g.id.length>0&&g.id.length<=100
  &&meetsTier(g.tier,"flowey")&&Number.isSafeInteger(g.start)&&Number.isSafeInteger(g.end)&&g.end>g.start
  &&Number.isSafeInteger(g.periods)&&g.periods>=1&&g.periods<=128)
  .sort((a,b)=>a.start-b.start);
}

export function scheduledMembership({expiresAt,tier,creditGrants,legacyUntil}={},now=Date.now()){
 const expiry=asTime(expiresAt);
 if(!(expiry>now))return {tier:"bubbles",expiry};
 const grants=membershipGrants(creditGrants);
 if(grants===null)return {tier:meetsTier(tier,"flowey")?tier:"flowey",expiry,legacy:true};
 const grant=grants.find(g=>g.start<=now&&now<g.end);
 if(grant)return {tier:grant.tier,grant,expiry};
 const legacy=asTime(legacyUntil);
 // Older branch-created schedules may not have an explicit legacy boundary.
 const boundary=Number.isFinite(legacy)?legacy:(grants[0]?.start??-Infinity);
 return boundary>now?{tier:"flowey",expiry,legacy:true}:{tier:"bubbles",expiry};
}

export function scheduledCreditPeriod(account,now=Date.now()){
 if(account.staff)return {key:"staff:"+monthKey(now),budget:0}; // Staff tier toggles never mint AI credits.
 const current=scheduledMembership(account,now);
 if(!meetsTier(current.tier,"flowey"))return {key:"inactive",budget:0};
 const g=current.grant;
 if(g){
  if(g.trial===true)return {key:g.id+":trial",budget:0,refreshAt:g.end};
  const calendar=Number.isSafeInteger(g.calendarAnchor)&&g.calendarAnchor>0?calendarCredit(g,now):null;
  const index=calendar?.index??Math.min(g.periods-1,Math.floor((now-g.start)/(30*DAY)));
  return {key:g.id+":"+index,budget:TIERS[current.tier].credits,
   refreshAt:Math.min(g.end,current.expiry,calendar?.refreshAt??(index===g.periods-1?g.end:g.start+(index+1)*30*DAY))};
 }
 // A stable key avoids a fresh budget from repeated legacy lookups. Imported
 // period metadata keeps its old key so any already recorded spend follows it.
 const elapsed=now-account.grantStart;
 if(account.grantId&&Number.isSafeInteger(account.periods)&&account.periods>0&&account.periods<=128&&elapsed>=0){
  const index=Math.min(account.periods-1,Math.floor(elapsed/(30*DAY)));
  return {key:account.grantId+":"+index,budget:TIERS[current.tier].credits};
 }
 return {key:"legacy:"+monthKey(now),budget:TIERS[current.tier].credits};
}
