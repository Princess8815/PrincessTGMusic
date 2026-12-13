import {currentTier} from "./membership-presentation.mjs";
import {meetsTier} from "./membership-tiers.mjs";
export const LEASE_MS=7*86400000;
export function offlineLease(state,now=Date.now()){
 const tier=currentTier(state,now);
 if(!meetsTier(tier,"flowey"))return null;
 const staff=state.staff===true&&state.override!=="free",expiry=Number(state.expiresAt);
 if(!staff&&(!Number.isFinite(expiry)||expiry<=now))return null;
 return {uid:state.uid,tier,verifiedAt:now,until:Math.min(now+LEASE_MS,staff?Infinity:expiry)};
}
export function validOfflineLease(lease,uid,now=Date.now()){
 return !!lease&&!!uid&&lease.uid===uid&&Number.isFinite(lease.verifiedAt)&&Number.isFinite(lease.until)&&now>=lease.verifiedAt&&now<lease.until&&lease.until<=lease.verifiedAt+LEASE_MS;
}
