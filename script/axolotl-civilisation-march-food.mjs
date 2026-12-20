import {TROOPS} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";

// Movement rations are separate from ongoing army upkeep. One food
// per upkeep point per two minutes travelled, rounded up once per order.
export const MARCH_RATION_INTERVAL_MS=120_000;
export function marchFoodCost(troops,outboundMs,inboundMs=outboundMs){
  if(!Number.isFinite(outboundMs)||!Number.isFinite(inboundMs)||outboundMs<0||inboundMs<0)return 0;
  const load=TROOPS.reduce((sum,unit)=>{
    const n=troops?.[unit.id];return sum+(Number.isSafeInteger(n)&&n>0?n*unit.food:0);
  },0);
  return Math.min(Number.MAX_SAFE_INTEGER,Math.ceil(load*(outboundMs+inboundMs)/MARCH_RATION_INTERVAL_MS));
}
export function quoteMarchFood(state,troops,outboundMs,inboundMs=outboundMs){
  const foodCost=marchFoodCost(troops,outboundMs,inboundMs), available=Math.max(0,state?.resources?.food??0);
  const short=Math.round(Math.max(0,foodCost-available)*100)/100;
  return {foodCost,foodAllowed:short===0,foodShort:short};
}
export function spendMarchFood(state,cost){
  if(!Number.isSafeInteger(cost)||cost<0)return false;
  if(cost===0)return true;
  if(!Number.isFinite(state?.resources?.food)||state.resources.food<cost)return false;
  state.resources.food=(Math.round(state.resources.food*100)-cost*100)/100;
  return true;
}
