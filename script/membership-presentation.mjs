import {TIERS,TIER_ORDER,activeTier,meetsTier,membershipPack} from "./membership-tiers.mjs";
import {scheduledMembership} from "./membership-schedule.mjs";

export const MAX_TIER_COPY=360;
export const tierLabel=(tier)=>TIERS[tier]?.name??TIERS.bubbles.name;
export const defaultTierCopy=()=>Object.fromEntries(TIER_ORDER.map(tier=>[tier,TIERS[tier].description]));
export function readTierCopy(raw) {
 const copy=defaultTierCopy();
 for(const tier of TIER_ORDER){const value=raw?.[tier];if(typeof value==="string"&&value.trim()&&value.trim().length<=MAX_TIER_COPY)copy[tier]=value.trim();}
 return copy;
}
export function validateTierCopy(raw) {
 const copy={};
 for(const tier of TIER_ORDER){const value=typeof raw?.[tier]==="string"?raw[tier].trim():"";if(!value||value.length>MAX_TIER_COPY)throw Error(tierLabel(tier)+" needs 1–"+MAX_TIER_COPY+" characters.");copy[tier]=value;}
 return copy;
}
export function currentTier(state,now=Date.now()) {
 if(!state?.ready||!state.uid||state.active===false)return "bubbles";
 const {tier}=scheduledMembership({expiresAt:state.expiresAt,tier:state.tier,creditGrants:state.creditGrants,legacyUntil:state.legacyUntil},now);
 // Recover the effective paid tier per current grant, while honoring intentional staff test views.
 if(state.staff)return activeTier({staff:true,override:state.override,active:true},now);
 return tier;
}
export function promotionEligible(state,now=Date.now()) {
 return !!state?.ready&&!!state.uid&&state.active!==false&&!meetsTier(currentTier(state,now),"aqualily");
}
export function tierOffers(tier,offers=[]) {
 if(!meetsTier(tier,"flowey"))return [];
 return [false,true].map(annual=>{const expected=membershipPack(tier,annual);return {annual,expected,available:offers.some(p=>p.kind==="membership"&&p.id===expected.id&&p.active!==false&&p.tier===tier&&p.priceCents===expected.priceCents&&p.days===expected.days)};});
}
export const TIER_PERKS={
 bubbles:[["Advertisements"],["No included PrincessTG Creative Credits"]],
 flowey:[["No ads"],["Existing members-only benefits in games"],["Offline music in the mobile app"],["Unlimited manual Video Studio editing and low-quality export"],["Low-quality AI image generation","creative"]],
 aqualily:[["All Flowey benefits"],["Exclusive Starlight Store items when available"],["Medium and high-quality Video Studio export"],["Medium and high-quality AI image generation","creative"],["Exclusive Axolotl RPG skilling area",true]],
 marina:[["All Aqualily benefits"],["Exclusive chat title",true],["Exclusive Axolotl RPG quest line",true]]
};
