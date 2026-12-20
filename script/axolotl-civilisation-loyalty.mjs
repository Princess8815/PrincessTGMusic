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
