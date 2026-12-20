export const LOYALTY_VERSION = 15;
export const LOYALTY_INTERVAL = 60;
const pct = (value, fallback=0) => Number.isSafeInteger(value) ? Math.max(0,Math.min(100,value)) : fallback;
export function restoreLoyalty(raw,tax=0){
  return {value:pct(raw?.value,100-tax),grievance:pct(raw?.grievance),
    seconds:Math.min(LOYALTY_INTERVAL-1,pct(raw?.seconds))};
}
export const targetLoyalty = (loyalty,tax=0) => Math.max(0,100-tax-loyalty.grievance);
export function advanceLoyalty(loyalty,tax,seconds=1){
  if(!loyalty || !seconds)return false;
  if(!loyalty.grievance && loyalty.value===targetLoyalty(loyalty,tax)){
    const changed=loyalty.seconds!==0;
    loyalty.seconds=0;
    return changed;
  }
  const total=loyalty.seconds+seconds;
  loyalty.seconds=total%LOYALTY_INTERVAL;
  for(let ticks=Math.floor(total/LOYALTY_INTERVAL);ticks>0;ticks--){
    loyalty.value+=Math.sign(targetLoyalty(loyalty,tax)-loyalty.value);
    loyalty.grievance=Math.max(0,loyalty.grievance-1);
    if(!loyalty.grievance && loyalty.value===targetLoyalty(loyalty,tax)){
      loyalty.seconds=0;
      break;
    }
  }
  return true;
}
// Apply only to the defending city, after the attack is resolved as a win.
export function applyRaidGrievance(loyalty){
  loyalty.value=Math.max(0,loyalty.value-5);
  loyalty.grievance=Math.min(100,loyalty.grievance+10);
  loyalty.seconds=0;
}

// Player-city rules. The exports above remain unchanged for barbarian recovery
// and for reading pre-Administration saves.
export const CITY_LOYALTY_COOLDOWN_MS=LOYALTY_INTERVAL*1000;
export const LEVY_LOYALTY_COST=15;
export const COMFORT_LOYALTY_GAIN=15;
export const COMFORT_GRIEVANCE_RELIEF=3;
export const LEVY_MATERIALS=Object.freeze({food:100,wood:100,stone:50,iron:40,gold:10});
export const cityMaximumLoyalty = loyalty => 100-pct(loyalty?.grievance);
export const cityTargetLoyalty = (loyalty,tax=0) => Math.min(cityMaximumLoyalty(loyalty),100-pct(tax));

export function restoreCityLoyalty(raw,tax=0,now=0){
  const city=restoreLoyalty(raw,pct(tax));
  city.value=Math.min(city.value,cityMaximumLoyalty(city));
  if(Number.isSafeInteger(raw?.nextActionAt)&&raw.nextActionAt>now)
    city.nextActionAt=Math.min(raw.nextActionAt,now+CITY_LOYALTY_COOLDOWN_MS);
  return city;
}
export function advanceCityLoyalty(loyalty,tax,seconds=1){
  if(!loyalty||!Number.isSafeInteger(seconds)||seconds<=0)return false;
  const ceiling=cityMaximumLoyalty(loyalty), target=cityTargetLoyalty(loyalty,tax);
  const capped=Math.min(pct(loyalty.value),ceiling), changed=capped!==loyalty.value;
  loyalty.value=capped;
  const elapsed=Math.min(LOYALTY_INTERVAL-1,pct(loyalty.seconds));
  if(capped===target){
    loyalty.seconds=0;
    return changed||elapsed!==0;
  }
  const total=elapsed+seconds, distance=Math.abs(target-capped);
  const count=Math.min(distance,Math.floor(total/LOYALTY_INTERVAL));
  loyalty.value+=Math.sign(target-capped)*count;
  loyalty.seconds=loyalty.value===target?0:total%LOYALTY_INTERVAL;
  return changed||count>0||elapsed!==loyalty.seconds;
}
export function applyCityRaidGrievance(loyalty){
  applyRaidGrievance(loyalty);
  loyalty.value=Math.min(loyalty.value,cityMaximumLoyalty(loyalty));
}

const money=n=>Number.isFinite(n)&&n>=0 ? Math.round(Math.min(n,1_000_000_000_000)*100) : 0;
const result=(extra={})=>({allowed:false,reason:"",waitSeconds:0,resource:"",quantity:0,costFood:0,loyaltyDelta:0,grievanceDelta:0,...extra});
export function cityLoyaltyQuote(state,action,now,{resource="gold",populationLimit=state?.population??0,resourceCapacity=100}={}){
  const loyalty=state?.loyalty, resources=state?.resources;
  if(!loyalty||!resources||!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(now+CITY_LOYALTY_COOLDOWN_MS))
    return result({reason:"Town Hall is not ready."});
  const waitSeconds=(loyalty.nextActionAt??0)>now?Math.ceil((loyalty.nextActionAt-now)/1000):0;
  const unavailable=reason=>result({reason,waitSeconds});
  const value=Math.min(pct(loyalty.value),cityMaximumLoyalty(loyalty));
  if(action==="levy"){
    if(!Object.hasOwn(LEVY_MATERIALS,resource))return unavailable("Choose a resource to levy.");
    const residents=Number.isSafeInteger(state.population)?Math.max(0,state.population):0;
    const gain=Math.min(money(resourceCapacity)-money(resources[resource]),residents*LEVY_MATERIALS[resource]);
    const reason=waitSeconds?"Wait for the Town Hall cooldown.":
      value<LEVY_LOYALTY_COST?"Levy requires at least "+LEVY_LOYALTY_COST+" Loyalty.":
      !residents?"No residents to levy.":gain<=0?"Storage is full.":"";
    return result({allowed:!reason,reason,waitSeconds,resource,quantity:Math.max(0,gain)/100,loyaltyDelta:-LEVY_LOYALTY_COST});
  }
  if(action==="comfort"){
    const grievance=pct(loyalty.grievance), relief=Math.min(COMFORT_GRIEVANCE_RELIEF,grievance);
    const newCap=100-grievance+relief, gained=Math.min(COMFORT_LOYALTY_GAIN,newCap-value);
    const costFood=Math.max(0,Math.floor(Number.isFinite(populationLimit)?populationLimit:0));
    const reason=waitSeconds?"Wait for the Town Hall cooldown.":
      !gained&&!relief?"Loyalty is already full.":money(resources.food)<money(costFood)?"Not enough Food to comfort residents.":"";
    return result({allowed:!reason,reason,waitSeconds,costFood,loyaltyDelta:gained,grievanceDelta:-relief});
  }
  return unavailable("Unknown Town Hall action.");
}
export function applyCityLoyaltyAction(state,action,now,options){
  const quote=cityLoyaltyQuote(state,action,now,options);
  if(!quote.allowed)return null;
  if(action==="levy")state.resources[quote.resource]=(money(state.resources[quote.resource])+money(quote.quantity))/100;
  else state.resources.food=(money(state.resources.food)-money(quote.costFood))/100;
  const loyalty=state.loyalty;
  loyalty.value=Math.min(pct(loyalty.value),cityMaximumLoyalty(loyalty))+quote.loyaltyDelta;
  loyalty.grievance=pct(loyalty.grievance)+quote.grievanceDelta;
  loyalty.nextActionAt=now+CITY_LOYALTY_COOLDOWN_MS;
  return quote;
}
