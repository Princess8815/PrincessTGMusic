import {classicBuildingData} from "./axolotl-civilisation-classic-data.mjs?v=classic-parity-1";
import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs?v=classic-parity-1";

export const classicConstructionEnabled=state=>state?.classicHousing===true&&state?.classicResources===true;
export const classicConstructionSeconds=(id,targetLevel)=>
  id==="townHall"&&targetLevel===1?null:classicBuildingData(id,targetLevel)?.seconds??null;

const extendedMultiplier=Object.freeze({house:1.6,farm:1.65,woodcutter:1.65,quarry:1.65,ironMine:1.65});
export function classicConstructionQuote(state,id,targetLevel){
  if(!classicConstructionEnabled(state)||!Number.isSafeInteger(targetLevel)||targetLevel<1)return null;
  if(id==="townHall"&&targetLevel===1)return null;
  if(targetLevel<=10)return classicBuildingData(id,targetLevel);
  if(!Object.hasOwn(extendedMultiplier,id))return null;
  // House and field levels above 10 are a Civilisation extension, not Evony Age I rows.
  const anchor=classicBuildingData(id,10),factor=extendedMultiplier[id]**(targetLevel-10);
  return {
    costs:Object.fromEntries(Object.entries(anchor.costs).map(([resource,cost])=>[resource,Math.min(MAX_STORAGE,Math.round(cost*factor))])),
    seconds:Math.min(30*86400,Math.round(anchor.seconds*factor*10)/10),
  };
}

// A few previously sold orders used longer historical estimates. These are
// ceilings for restoring paid jobs, not the price or timer for new work.
const previousLevelTen=Object.freeze({townHall:461170,walls:921610});
export function previousClassicConstructionSeconds(state,id,targetLevel){
  if(!classicConstructionEnabled(state)||!Number.isSafeInteger(targetLevel)||targetLevel<1||targetLevel>10)return 0;
  if(id==="school")return 600*2**(targetLevel-1);
  return targetLevel===10&&Object.hasOwn(previousLevelTen,id)?previousLevelTen[id]:0;
}
