import {cityUpgradeBonus} from "./axolotl-civilisation-city-plots.mjs";
import {CLASSIC_FIELD_FOR,CLASSIC_CAPACITY_PER_CREW,fieldCrewTotal} from "./axolotl-civilisation-classic-resources.mjs";
export const RESOURCE_CAP = 100;
export const MAX_STORAGE = 1_000_000_000_000; // Keep hundredths well within safe integer precision.
const warehouseLevels = state => (state.buildings?.storehouse ?? 0)+cityUpgradeBonus(state,"storehouse");
const applyWarehouse = (base,levels) => Math.min(MAX_STORAGE,Math.floor(base * 1.1 ** levels));
export const capacityForStorehouses = count => applyWarehouse(RESOURCE_CAP,count);
export function resourceCap(state,material){
  const levels=warehouseLevels(state);
  if(!state.classicResources||material===undefined)return capacityForStorehouses(levels);
  if(material==="gold")return MAX_STORAGE; // Numeric safety ceiling, not a production cap.
  const id=CLASSIC_FIELD_FOR[material];
  // Older cities can still gather enough to buy the first field of a missing type.
  const base=id?Math.max(600,fieldCrewTotal(state,id)*CLASSIC_CAPACITY_PER_CREW):RESOURCE_CAP;
  return applyWarehouse(base,levels);
}

// Quest grants can be stored above the natural production limit in Solo.
export function creditQuestResources(state,rewards){
  for(const [id,quantity] of Object.entries(rewards??{})){
    const current=state.resources?.[id];
    if(!Number.isFinite(current)||!Number.isFinite(quantity)||quantity<=0)continue;
    const limit=state.classicResources?MAX_STORAGE:resourceCap(state,id);
    state.resources[id]=Math.max(current,Math.min(limit,(Math.round(current*100)+Math.round(quantity*100))/100));
  }
}
