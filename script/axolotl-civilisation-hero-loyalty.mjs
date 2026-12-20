import {heroLevel} from "./axolotl-civilisation-heroes.mjs";

// Classic Evony's hero loyalty cap, recruitment and Gold Rewards are
// retained. Combat loss/capture chances below are Civilisation balance
// choices: the available original material does not establish exact odds.
export const HERO_LOYALTY_MAX=100;
export const HERO_LOYALTY_AT_HIRE=70;
export const HERO_LOYALTY_AT_PERSUASION=0;
export const HERO_LOYALTY_REWARD_COOLDOWN_MS=15*60_000;
export const HERO_LOYALTY_REWARD_GAIN=5;
export const HERO_LOYALTY_LOSS_ON_DEFEAT=5;
export const HERO_LOYALTY_CAPTURE_THRESHOLD=50;

const validId=id=>typeof id==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id)
  &&id!=="constructor"&&id!=="prototype";
const record=value=>value&&typeof value==="object"&&!Array.isArray(value);
const timestamp=value=>Number.isSafeInteger(value)&&value>=0?value:null;
const stored=(records,id)=>validId(id)&&record(records)&&Object.hasOwn(records,id)?records[id]:undefined;
function normalize(raw,capturedRecruit=false){
  const loyalty=Number.isInteger(raw?.loyalty)?Math.min(HERO_LOYALTY_MAX,Math.max(0,raw.loyalty)):
    capturedRecruit?HERO_LOYALTY_AT_PERSUASION:HERO_LOYALTY_AT_HIRE;
  return {loyalty, rewardedAt:timestamp(raw?.rewardedAt), lastDefeatAt:timestamp(raw?.lastDefeatAt),
    ...(raw?.captured===true?{captured:true}:{})};
}
export function restoreHeroLoyalty(raw,heroes){
  const keys=record(heroes)?Object.keys(heroes):record(raw)?Object.keys(raw):[];
  return Object.fromEntries(keys.filter(validId).map(id=>[id,normalize(stored(raw,id))]));
}
export const heroLoyalty=(records,id)=>normalize(stored(records,id)).loyalty;
export function recordHeroLoyaltyRecruit(records,id,{captured=false}={}){
  if(!record(records)||!validId(id))return false;
  records[id]=normalize(null,captured);
  return records[id];
}
const hundredths=n=>Math.round(n*100);
export function heroLoyaltyRewardQuote(state,records,id,at,{away=false}={}){
  const hero=validId(id)&&record(state?.heroes)&&Object.hasOwn(state.heroes,id)?state.heroes[id]:null;
  const row=normalize(stored(records,id));
  const level=hero&&Number.isSafeInteger(hero.xp)&&hero.xp>=0?heroLevel(hero.xp):0;
  const goldCost=level*100, gain=Math.min(HERO_LOYALTY_REWARD_GAIN,HERO_LOYALTY_MAX-row.loyalty), now=timestamp(at);
  const readyAt=row.rewardedAt===null?null:Math.min(Number.MAX_SAFE_INTEGER,row.rewardedAt+HERO_LOYALTY_REWARD_COOLDOWN_MS);
  const gold=Number.isFinite(state?.resources?.gold)?state.resources.gold:0;
  const reason=!hero||!level||row.captured?"There is no hired hero to reward.":
    now===null?"Reward time is unavailable.":away||state.expeditions?.march?.hero===id?"Wait for this hero to return first.":
    gain===0?"Loyalty is already 100.":readyAt!==null&&now<readyAt?"This hero was rewarded recently.":
    gold<goldCost?"Not enough gold.":"";
  return {allowed:!reason,reason,goldCost,gold:goldCost,gain,loyalty:row.loyalty,readyAt};
}
export function rewardHeroLoyalty(state,records,id,at,options){
  if(!record(records))return {allowed:false,reason:"Hero loyalty is unavailable."};
  const quote=heroLoyaltyRewardQuote(state,records,id,at,options);
  if(!quote.allowed)return quote;
  state.resources.gold=(hundredths(state.resources.gold)-hundredths(quote.goldCost))/100;
  const row=normalize(stored(records,id));
  records[id]={...row,loyalty:row.loyalty+quote.gain,rewardedAt:at};
  return {...quote,loyalty:records[id].loyalty,readyAt:Math.min(Number.MAX_SAFE_INTEGER,at+HERO_LOYALTY_REWARD_COOLDOWN_MS)};
}
function seededRoll(id,at,battleKey){
  let h=2166136261;
  for(const c of id+":"+String(at)+":"+String(battleKey??""))h=Math.imul(h^c.codePointAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);
  h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/4294967296;
}

/**
 * Real defeats cost loyalty. At 50 or less, an eligible enemy can capture the
 * commander; lower loyalty makes this more likely. No passive loyalty loss.
 * The caller handles roster ownership/captivity if it receives captured=true.
 * Replaying the same or an older battle timestamp never applies a loss twice.
 */
export function resolveHeroLoyaltyBattle(records,id,{won,at,scouting=false,canCapture=false,roll,battleKey}={}){
  const row=normalize(stored(records,id)),battleAt=timestamp(at);
  const result={changed:false,loyalty:row.loyalty,lost:0,captured:false,captureRisk:0};
  if(!record(records)||!validId(id)||won!==false||scouting||battleAt===null||row.captured||
     (row.lastDefeatAt!==null&&battleAt<=row.lastDefeatAt))return result;
  const loyalty=Math.max(0,row.loyalty-HERO_LOYALTY_LOSS_ON_DEFEAT);
  const captureRisk=canCapture&&loyalty<=HERO_LOYALTY_CAPTURE_THRESHOLD?(1+HERO_LOYALTY_CAPTURE_THRESHOLD-loyalty)/100:0;
  const sample=captureRisk?(typeof roll==="function"?roll():Number.isFinite(roll)?roll:seededRoll(id,battleAt,battleKey)):1;
  const captured=captureRisk>0&&Number.isFinite(sample)&&sample>=0&&sample<captureRisk;
  records[id]={...row,loyalty,lastDefeatAt:battleAt,...(captured?{captured:true}:{})};
  return {changed:true,loyalty,lost:row.loyalty-loyalty,captured,captureRisk};
}
