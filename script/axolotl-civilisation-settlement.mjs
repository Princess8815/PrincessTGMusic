import {soloSpeed,soloMarchMillis} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {marchFoodCost} from "./axolotl-civilisation-march-food.mjs?v=production-cap-1";
import {citySlot,cityRoster} from "./axolotl-civilisation-empire.mjs?v=production-cap-1";
import {marchCapacity} from "./axolotl-civilisation-expeditions.mjs?v=production-cap-1";
import {TROOP_BY_ID,TROOP_MAX,troopStats} from "./axolotl-civilisation-training.mjs?v=production-cap-1";
import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs?v=production-cap-1";
import {CITY_SECTOR_SIZE,battleTile,resourceTile,legacyResourceTile,worldCity,worldCoordinate,worldDistance} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";

export const SETTLEMENT_WORKERS=250;
const oldCosts=Object.freeze({food:100,wood:100,stone:100,iron:100,gold:100});
export const SETTLEMENT_SUPPLIES_VERSION=2;
export const SETTLEMENT_STOCKPILE=5000;
export const SETTLEMENT_COSTS=Object.freeze(Object.fromEntries(Object.keys(oldCosts).map(id=>[id,10000])));
function supplyCost(food,version){
  if(version!==SETTLEMENT_SUPPLIES_VERSION)return {...oldCosts,food:Math.max(oldCosts.food,food)};
  return {...SETTLEMENT_COSTS,food:SETTLEMENT_STOCKPILE+Math.max(SETTLEMENT_STOCKPILE,food)};
}
export function stockFoundedCity(state,suppliesVersion){
  if(!state||suppliesVersion!==SETTLEMENT_SUPPLIES_VERSION)return false;
  for(const id of Object.keys(SETTLEMENT_COSTS))state.resources[id]=SETTLEMENT_STOCKPILE;
  state.troops.worker=SETTLEMENT_WORKERS;
  return true;
}
const settlementTroops=Object.freeze({worker:SETTLEMENT_WORKERS});
const regionId=(value,fallback=1)=>Number.isSafeInteger(value)&&value>=1?value:fallback;
const enoughSupplies=(state,costs=SETTLEMENT_COSTS)=>Object.entries(costs).every(([id,cost])=>Number.isFinite(state?.resources?.[id])&&state.resources[id]>=cost);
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

export function settlementQuote({state,empire,totals,roster,place,target,busy=false,chargeFood=false}={}){
  const owned=roster??(empire?cityRoster(empire):[]);
  const site=settlementSite({roster:owned,place,target});
  const from=worldCity(place), requirements=[];
  const slot=citySlot(empire,totals), goal=slot.goal;
  if(!site)requirements.push("Choose an empty Plains tile.");
  for(const requirement of slot.requirements)requirements.push(Number.isSafeInteger(empire?.cityCapacity)?requirement:"Requires "+requirement+" for an open city slot.");
  if(busy||state?.expeditions?.march)requirements.push("Finish your active march first.");
  if(marchCapacity(state??{})<SETTLEMENT_WORKERS)requirements.push("Build a Rally Spot to send the settlers.");
  const workers=Number.isSafeInteger(state?.troops?.worker)?state.troops.worker:0;
  if(workers<SETTLEMENT_WORKERS)requirements.push("Requires 250 trained Workers ("+workers+" at home).");
  const speed=state?.techLevels?troopStats(state,TROOP_BY_ID.worker).speed:TROOP_BY_ID.worker.speed;
  const distance=site?worldDistance(from,{x:site.worldX,y:site.worldY}):0;
  const seconds=site?soloMarchMillis(state,Math.max(1000,Math.ceil(distance*2400/speed)*1000))/1000:0;
  const foodCost=chargeFood?marchFoodCost(settlementTroops,seconds*1000,0):0;
  const costs=supplyCost(foodCost,SETTLEMENT_SUPPLIES_VERSION);
  const materials=Object.entries(costs).filter(([id,cost])=>!(state?.resources?.[id]>=cost)).map(([id,cost])=>cost+" "+id);
  if(materials.length)requirements.push("Requires "+materials.join(", ")+".");
  return {allowed:requirements.length===0,reason:requirements[0]??"",requirements,settlement:site,
    troops:settlementTroops,costs,foodCost,suppliesVersion:SETTLEMENT_SUPPLIES_VERSION,from,distance,speed,seconds,travelMs:seconds*1000,goal};
}

export function reserveSettlement(state,quote){
  const costs=supplyCost(quote?.foodCost??0,SETTLEMENT_SUPPLIES_VERSION);
  if(!quote?.allowed||!quote.settlement||state?.expeditions?.march||!canTransport(state)||!enoughSupplies(state,costs))return false;
  state.troops.worker-=SETTLEMENT_WORKERS;
  for(const [id,cost] of Object.entries(costs))state.resources[id]=(asHundredths(state.resources[id])-cost*100)/100;
  return true;
}

// Call only after consuming the external campaign's pending-settlement record.
export function refundSettlement(state,foodSpent=0,suppliesVersion){
  if(!state?.troops||!state.resources)return false;
  state.troops.worker=Math.min(TROOP_MAX,(Number.isSafeInteger(state.troops.worker)?Math.max(0,state.troops.worker):0)+SETTLEMENT_WORKERS);
  const used=Number.isSafeInteger(foodSpent)&&foodSpent>0?foodSpent:0;
  for(const [id,cost] of Object.entries(supplyCost(used,suppliesVersion))){
    const refund=id==="food"?Math.max(0,cost-used):cost;
    state.resources[id]=Math.min(MAX_STORAGE,(asHundredths(state.resources[id])+refund*100)/100);
  }
  return true;
}
