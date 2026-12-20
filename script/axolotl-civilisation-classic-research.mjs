import {classicResearchData} from "./axolotl-civilisation-classic-data.mjs?v=classic-parity-1";

// Original browser Evony's base timers; mayor Intelligence and item speedups
// remain independent. This older table is only for restoring prepaid jobs.
const PREVIOUS_BASE_SECONDS=Object.freeze({construction:1800,machinery:2400,militaryScience:900,militaryTradition:1200,archery:2400});
export const CLASSIC_RESEARCH_PRICE_PROFILE="classic-evony";
export const classicResearchSeconds=(id,target)=>classicResearchData(id,target)?.seconds??null;
export function previousClassicResearchSeconds(id,target){
  if(!Object.hasOwn(PREVIOUS_BASE_SECONDS,id)||!Number.isSafeInteger(target)||target<1||target>10)return null;
  return PREVIOUS_BASE_SECONDS[id]*2**(target-1);
}
