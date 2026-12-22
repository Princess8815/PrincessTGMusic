import {npcConstructionRate,NPC_RESOURCE_SPEED,NPC_GROWTH_DEMAND_SPEED} from "./axolotl-civilisation-npc-pacing.mjs?v=solo-speed-10x-1";

const CAP=750_000;
const MATERIALS=["food","wood","stone","iron"];
const GROWTH_COST=[100,100,75,50];
const OUTPUT=[125,130,95,65];
const STARTER_UNITS={peaceful:5,easy:9,normal:15,hard:30};
export const NPC_FOUNDING_COST=Object.freeze([1700,2800,1800,950]);
export const npcOutpostUpgradeCost=level=>[150,300,225,125].map(n=>n*Math.max(1,Math.min(10,level+1)));
export function restoreNpcTreasury(raw){
  return Object.fromEntries(MATERIALS.map(id=>[id,Number.isSafeInteger(raw?.[id])?Math.min(CAP,Math.max(0,raw[id])):0]));
}
export const npcCanPay=(rival,cost)=>MATERIALS.every((id,i)=>(rival.treasury?.[id]??0)>=cost[i]);
export function spendNpcMaterials(rival,cost){
  if(!npcCanPay(rival,cost))return false;
  for(let i=0;i<MATERIALS.length;i++)rival.treasury[MATERIALS[i]]-=cost[i];
  return true;
}

// Elapsed work is integer and deterministic. Fractional production is
// distributed across minutes, so a reload neither creates nor loses stock.
function units(minute,score,divisor){
  const share=Math.floor(score/divisor), remainder=score%divisor;
  return share+Math.floor(minute*remainder/divisor)-Math.floor((minute-1)*remainder/divisor);
}
export function advanceNpcEconomy(rival,{difficulty,minute,capacity,legacyGrowth}){
  if(!Number.isSafeInteger(minute)||minute<1||!Number.isSafeInteger(capacity)||capacity<=0)return 0;
  const base=legacyGrowth===null?STARTER_UNITS[difficulty]:legacyGrowth*15;
  if(!Number.isSafeInteger(base)||base<=0)return 0;
  const score=base*npcConstructionRate(rival.id)*Math.min(1200,capacity);
  // Maximum score * absolute game minutes can exceed a safe integer, so take
  // only the bounded phase of the rational cadence. The static divisor is an
  // integer period and does not alter the tick delta.
  const period=15_000_000, phase=minute%period||period;
  for(let i=0;i<MATERIALS.length;i++){
    const id=MATERIALS[i];
    rival.treasury[id]=Math.min(CAP,rival.treasury[id]+units(phase,score*OUTPUT[i]*NPC_RESOURCE_SPEED,period));
  }
  const wanted=Math.min(240_000-rival.power,units(phase,score*NPC_GROWTH_DEMAND_SPEED,period));
  const built=MATERIALS.reduce((n,id,i)=>Math.min(n,Math.floor(rival.treasury[id]/GROWTH_COST[i])),wanted);
  if(built>0)spendNpcMaterials(rival,GROWTH_COST.map(n=>n*built));
  return built;
}
