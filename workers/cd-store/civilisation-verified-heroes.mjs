import {canLeadArmy,assignHero,heroCandidate,heroHireRequirement,heroStats,hireHero,HERO_ATTRIBUTES,HERO_IDS,innRecruitChoices,investHeroPoint} from "../../script/axolotl-civilisation-heroes.mjs";
import {heroLoyaltyRewardQuote,recordHeroLoyaltyRecruit,rewardHeroLoyalty} from "../../script/axolotl-civilisation-hero-loyalty.mjs";
import {mayorPrisoners,recruitedMayorName} from "../../script/axolotl-civilisation-mayors.mjs";

const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const validId=id=>HERO_IDS.includes(id);
function verifiedContext(ctx){
  const {state,accountId,cityId,at,loyalty,campaign,rivalMarch}=ctx??{};
  if(typeof accountId!=="string"||!accountId||!Number.isSafeInteger(cityId)||cityId<1||
     !Number.isSafeInteger(at)||at<0||!isRecord(loyalty)||!isRecord(state?.heroes)||!Number.isFinite(state?.resources?.gold))return null;
  const held=new Set(mayorPrisoners(campaign).filter(row=>row.defender.kind==="player"&&row.defender.id===String(cityId)&&
    (row.status==="held"||row.status==="recruiting"||row.returnPending)).map(row=>row.mayor.id));
  const captured=id=>held.has(id)||(Object.hasOwn(loyalty,id)&&loyalty[id]?.captured===true);
  const away=id=>state.expeditions?.march?.hero===id||(rivalMarch?.origin===cityId&&rivalMarch.hero===id)||Boolean(campaign?.infinity?.waves?.some(w=>w.campaign===campaign.infinityCampaign&&w.cityId===cityId&&w.hero===id));
  return {state,at,loyalty,campaign,cityId,scope:"verified:"+accountId+":city:"+cityId,captured,away};
}
export function verifiedHeroAvailable(context,id){const ctx=verifiedContext(context);return !!ctx&&canLeadArmy(ctx.state,id)&&!ctx.captured(id)&&!ctx.away(id);}
function offers(ctx){
  return innRecruitChoices(ctx.state,ctx.at,ctx.scope,ctx.captured);
}

/** Supply trusted worker inputs only: authenticated account, active city UID, advanced
 * gameplay time, computed city state, and the roster's city-scoped loyalty record.
 * No client clock, prices, candidate rolls, XP or replacements are accepted. */
export function verifiedHeroView(context){
  const ctx=verifiedContext(context);
  if(!ctx)return null;
  return {
    candidates:offers(ctx).map(id=>({id,...heroCandidate(ctx.state,id,ctx.scope),
      blocked:heroHireRequirement(ctx.state,id,{rotating:true})})),
    heroes:HERO_IDS.filter(id=>Object.hasOwn(ctx.state.heroes,id)&&!ctx.captured(id)).map(id=>({
      id,name:recruitedMayorName(ctx.campaign,ctx.cityId,id),stats:heroStats(ctx.state,id),away:ctx.away(id),
      reward:heroLoyaltyRewardQuote(ctx.state,ctx.loyalty,id,ctx.at,{away:ctx.away(id)}),
    })),
  };
}

export function applyVerifiedHeroCommand(context,action,args){
  const ctx=verifiedContext(context);
  if(!ctx||!isRecord(args)||!Object.hasOwn(args,"id")||!validId(args.id)||ctx.captured(args.id)||ctx.away(args.id))return false;
  const {state,scope,loyalty,at}=ctx,{id}=args;
  const keys=Object.keys(args);
  if(action==="hire-hero"&&keys.length===1){
    if(!offers(ctx).includes(id)||!hireHero(state,id,scope,{rotating:true}))return false;
    recordHeroLoyaltyRecruit(loyalty,id);
    return true;
  }
  if(!Object.hasOwn(state.heroes,id))return false;
  if(action==="assign-hero"&&keys.length===2&&Object.hasOwn(args,"role"))
    return assignHero(state,id,args.role);
  if(action==="invest-hero-point"&&keys.length===2&&Object.hasOwn(args,"attribute")&&HERO_ATTRIBUTES.includes(args.attribute)&&heroStats(state,id)?.unspent>0)
    return investHeroPoint(state,id,args.attribute);
  if(action==="reward-hero"&&keys.length===1)
    return rewardHeroLoyalty(state,loyalty,id,at).allowed;
  return false;
}
