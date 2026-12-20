import {cityGoal,cityRoster} from "./axolotl-civilisation-empire.mjs";
import {medalName} from "./axolotl-civilisation-medals.mjs";
import {marchCapacity} from "./axolotl-civilisation-expeditions.mjs";
import {TROOP_BY_ID,TROOP_MAX,troopStats} from "./axolotl-civilisation-training.mjs";
import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs";
import {CITY_SECTOR_SIZE,battleTile,resourceTile,legacyResourceTile,worldCity,worldCoordinate,worldDistance} from "./axolotl-civilisation-world-map.mjs";

export const SETTLEMENT_WORKERS=250;
export const SETTLEMENT_COSTS=Object.freeze({food:100,wood:100,stone:100,iron:100,gold:100});
const settlementTroops=Object.freeze({worker:SETTLEMENT_WORKERS});
const regionId=(value,fallback=1)=>Number.isSafeInteger(value)&&value>=1?value:fallback;
const enoughSupplies=state=>Object.entries(SETTLEMENT_COSTS).every(([id,cost])=>Number.isFinite(state?.resources?.[id])&&state.resources[id]>=cost);
const canTransport=state=>Number.isSafeInteger(state?.troops?.worker)&&state.troops.worker>=SETTLEMENT_WORKERS&&marchCapacity(state)>=SETTLEMENT_WORKERS;
const asHundredths=value=>Math.round((Number.isFinite(value)?Math.max(0,value):0)*100);

function worldOccupied(city,region,x,y){
  if(!city)return false;
  const rival=city.kind==="rival-city"||/^rival-\d+$/.test(city.id??"");
  if(regionId(city.region,rival&&city.region===0?1:region)!==region)return false;
  const location=rival?{x:city.worldX??city.x,y:city.worldY??city.y}:worldCity(city);
  return location.x===x&&location.y===y;
}
export function settlementSite({roster=[],place,target}={}){
  const region=regionId(place?.region),x=target?.worldX??target?.x,y=target?.worldY??target?.y;
  if(!worldCoordinate(x)||!worldCoordinate(y)||regionId(target?.region,region)!==region)return null;
  if(battleTile(x,y)||(target?.legacyTerrain===true?legacyResourceTile:resourceTile)(x,y,place)?.type!=="plains")return null;
  if(roster.some(city=>worldOccupied(city,region,x,y)))return null;
  return {x:Math.floor(x/CITY_SECTOR_SIZE),y:Math.floor(y/CITY_SECTOR_SIZE),worldX:x,worldY:y,region,settlement:true};
}

export function settlementQuote({state,empire,totals,roster,place,target,busy=false}={}){
  const owned=roster??(empire?cityRoster(empire):[]);
  const site=settlementSite({roster:owned,place,target});
  const from=worldCity(place), requirements=[];
  const goal=cityGoal((empire?.cities?.length??0)+1);
  if(!site)requirements.push("Choose an empty Plains tile.");
  if(!empire||!(totals?.prestige>=goal.prestige))requirements.push("Requires "+goal.prestige+" Prestige for an open city slot.");
  if(!empire||!((empire.medals?.[goal.medalTier]??0)>=goal.medals))requirements.push("Requires "+goal.medals+" "+medalName(goal.medalTier,goal.medals)+" for an open city slot.");
  if(busy||state?.expeditions?.march)requirements.push("Finish your active march first.");
  if(marchCapacity(state??{})<SETTLEMENT_WORKERS)requirements.push("Build a Rally Spot to send the settlers.");
  const workers=Number.isSafeInteger(state?.troops?.worker)?state.troops.worker:0;
  if(workers<SETTLEMENT_WORKERS)requirements.push("Requires 250 trained Workers ("+workers+" at home).");
  const materials=Object.entries(SETTLEMENT_COSTS).filter(([id,cost])=>!(state?.resources?.[id]>=cost)).map(([id,cost])=>cost+" "+id);
  if(materials.length)requirements.push("Requires "+materials.join(", ")+".");
  const speed=state?.techLevels?troopStats(state,TROOP_BY_ID.worker).speed:TROOP_BY_ID.worker.speed;
  const distance=site?worldDistance(from,{x:site.worldX,y:site.worldY}):0;
  const seconds=site?Math.max(1,Math.ceil(distance*2400/speed)):0;
  return {allowed:requirements.length===0,reason:requirements[0]??"",requirements,settlement:site,
    troops:settlementTroops,costs:SETTLEMENT_COSTS,from,distance,speed,seconds,travelMs:seconds*1000,goal};
}

export function reserveSettlement(state,quote){
  if(!quote?.allowed||!quote.settlement||state?.expeditions?.march||!canTransport(state)||!enoughSupplies(state))return false;
  state.troops.worker-=SETTLEMENT_WORKERS;
  for(const [id,cost] of Object.entries(SETTLEMENT_COSTS))state.resources[id]=(asHundredths(state.resources[id])-cost*100)/100;
  return true;
}

// Call only after consuming the external campaign's pending-settlement record.
export function refundSettlement(state){
  if(!state?.troops||!state.resources)return false;
  state.troops.worker=Math.min(TROOP_MAX,(Number.isSafeInteger(state.troops.worker)?Math.max(0,state.troops.worker):0)+SETTLEMENT_WORKERS);
  for(const [id,cost] of Object.entries(SETTLEMENT_COSTS))state.resources[id]=Math.min(MAX_STORAGE,(asHundredths(state.resources[id])+cost*100)/100);
  return true;
}
