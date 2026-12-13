import {activeMembershipStaff} from "../../script/staff-membership-core.mjs";
import {scheduledMembership} from "../../script/membership-schedule.mjs";
import {fieldsToState} from "./membership-fulfillment.mjs";

const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export const TOPUP_ID="creative-credits-2-usd";
export const TOPUP_PRICE=200;
const TAX=/^txcd_\d{8}$/;
export function topupRate(account){
 return account?.staff===true||account?.tier==="marina"?1:account?.tier==="aqualily"?2:null;
}
export function creativePack(rate,taxCode){
 if(![1,2].includes(rate)||!TAX.test(taxCode??""))return null;
 const credits=TOPUP_PRICE*10/rate;
 return {id:TOPUP_ID,kind:"creative",priceCents:TOPUP_PRICE,credits,active:true,taxCode,
  name:credits.toLocaleString("en-US")+" Creative Credits",description:"One-time Creative Credit purchase. No membership or subscription changes."};
}
export function validateCreativeSnapshot(p){
 const rate=2000/p?.credits,canonical=creativePack(rate,p?.taxCode);
 if(!canonical||p.kind!==canonical.kind||p.id!==canonical.id||p.priceCents!==canonical.priceCents||p.credits!==canonical.credits)
  fail("Creative Credit purchase does not match.",409);
 return canonical;
}
export async function creativeTopupOffer({account,uid,read,mode,taxCode,now}){
 if(!TAX.test(taxCode??""))return {pack:null,memberPath:null,member:null};
 const a={role:account?.fields?.role?.stringValue,status:account?.fields?.status?.stringValue};
 const staff=activeMembershipStaff(a);
 const memberPath=staff?null:(mode==="test"?"digitalTestMemberships/":"memberships/")+uid;
 const member=memberPath?await read(memberPath):null;
 const tier=staff?null:scheduledMembership(fieldsToState(member?.fields),now).tier;
 return {pack:creativePack(topupRate({staff,tier}),taxCode),memberPath,member};
}
export function topupEnabled(env){
 return env.CREATIVE_TOPUP_CHECKOUT==="yes"&&(env.STORE_MODE==="test"||env.CREATIVE_TOPUP_LIVE==="yes")
  &&TAX.test(env.CREATIVE_TOPUP_TAX_CODE??"")&&!!env.CREATIVE_DB;
}
