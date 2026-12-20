export const PRESTIGE_VERSION=12;
export const MAX_PRESTIGE=1_000_000_000;
const BASE={hut:3,house:8,bigHouse:16,farm:5,woodcutter:5,quarry:5,ironMine:5,school:10,researchFacility:15,storehouse:5,tavern:12,workshop:15,rallyStation:25,townHall:40};
export const buildingPrestige=(id,level)=>BASE[id]*(id==="townHall"?level:Math.min(3,1+Math.floor((level-1)/10)))||0;
export const researchPrestige=(level)=>8+level*4;
export const troopPrestige=(count,tier)=>count*Math.max(1,tier);
export const fortPrestige=(count,wallLevel)=>count*Math.max(1,Math.ceil(wallLevel/2));
export function addPrestige(state,amount) {
  if(!Number.isFinite(amount)||amount<=0)return;
  state.prestige=Math.min(MAX_PRESTIGE,(state.prestige??0)+Math.floor(amount));
  state.economyVersion=Math.max(state.economyVersion??0,PRESTIGE_VERSION);
}
export function legacyPrestige(state,troops,forts) {
  let total=(state.huts??0)*3;
  for(const [id,count] of Object.entries(state.buildings??{})){
    for(let level=id==="townHall"?2:1;level<=count;level++)total+=buildingPrestige(id,level);
  }
  for(const n of Object.values(state.techLevels??{}))for(let level=1;level<=n;level++)total+=researchPrestige(level);
  for(const unit of troops)total+=troopPrestige(state.troops?.[unit.id]??0,unit.barracks);
  for(const [id,item] of Object.entries(forts))total+=fortPrestige(state.expeditions?.forts?.[id]??0,item.wallLevel);
  for(const [tier,data] of Object.entries(state.expeditions?.stages??{}))total+=(data.clears??0)*Number(tier)*25;
  for(const [id,data] of Object.entries(state.expeditions?.barbarians??{}))total+=(data.clears??0)*Number(id.slice(1))*40;
  return Math.min(MAX_PRESTIGE,total);
}
