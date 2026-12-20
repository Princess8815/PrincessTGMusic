import {CITY_CATALOG,STACKED_CITY,EXTRA_CITY,HOUSING_GROWTH} from "./axolotl-civilisation-city-plots.mjs";
import {FIELD_BUILDINGS} from "./axolotl-civilisation-town-hall.mjs";
import {DEFAULT_SOLO_PLAN as PLAN,hallCells,PLAN_CELLS} from "./axolotl-civilisation-planner.mjs?v=saved-city-1";
import {restoreCivilisation} from "./axolotl-civilisation-core.mjs?v=classic-parity-1";
import {BARBARIAN_CITIES} from "./axolotl-civilisation-barbarian-cities.mjs?v=classic-parity-1";
import {barbarianCityStatus,lootTotal} from "./axolotl-civilisation-expeditions.mjs?v=classic-parity-1";
import {battleTile,worldCity,CITY_SECTOR_SIZE} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";
import {citySlot} from "./axolotl-civilisation-empire.mjs?v=classic-parity-1";

export const BARBARIAN_CITY_PLOTS=32;
const STRUCTURES=Object.keys(CITY_CATALOG).filter(id=>!["townHall","researchFacility","walls"].includes(id));

export function conquestSlot(empire,totals){
  const slot=citySlot(empire,totals);
  return {...slot,reason:slot.available?"An open city slot is available. A winning attack at 0% Loyalty takes the city automatically.":
    Number.isSafeInteger(empire?.cityCapacity)?slot.requirements[0]:"No open city slot. Requires "+slot.requirements.join(", ")+"."};
}

export function conquestCheck({state,empire,totals,roster,place,report,time}){
  const tile=battleTile(report?.route?.toX,report?.route?.toY);
  if(tile?.kind!=="barbarian"||!report.won||report.at!==time||report.wallAfter||
    Object.values(report.enemyAfter??{}).some(Boolean)||!Object.values(report.returned??{}).some(Boolean))return null;
  const region=place.region??1;
  const captured=roster.some(city=>city.region===region&&worldCity(city).x===tile.x&&worldCity(city).y===tile.y);
  const breach=state.expeditions?.barbarians?.[tile.id];
  if(captured||breach?.loyaltyAt!==time||breach.loyalty?.value!==0)return null;
  const slot=conquestSlot(empire,totals);
  return {allowed:slot.available,reason:slot.reason,goal:slot.goal,tile,status:barbarianCityStatus(state,tile,time)};
}

export function inheritBarbarianCity(check,time){
  if(!check?.allowed||check.tile?.kind!=="barbarian")return null;
  const {tile,status}=check,level=tile.level;
  if(!BARBARIAN_CITIES[level-1])return null;
  const blocked=new Set([...hallCells(PLAN.hall),...PLAN.roads]);
  const slots=Array.from({length:PLAN_CELLS},(_,cell)=>cell).filter(cell=>!blocked.has(cell)).map(cell=>cell+1);
  const layout=[...STRUCTURES,...Array(slots.length-STRUCTURES.length).fill("house")];
  const buildings={townHall:level,workshop:level,hospital:level,tavern:level,rallyStation:level};
  const fieldLevels={};
  for(const id of FIELD_BUILDINGS){buildings[id]=1;if(level>1)fieldLevels[id]={0:level};}
  const city={base:{townHall:1},lots:{},levels:{walls:level},barracks:[level],housing:{},plan:PLAN};
  let huts=0;
  for(const [i,id] of layout.entries()){
    city.lots[slots[i]]={id,level,...(id==="barracks"?{slot:1}:{})};
    if(EXTRA_CITY.includes(id))city.levels[id]=level;
    else if(Object.hasOwn(HOUSING_GROWTH,id))city.housing[id]=1;
    else if(id==="hut")huts++;
    else if(STACKED_CITY.includes(id))buildings[id]=(buildings[id]??0)+1;
  }
  // Inherit surviving supplies, not a copy of the original NPC stockpile or troops.
  const state=restoreCivilisation({economyVersion:17,landCostVersion:2,lastTickAt:time,huts,city,buildings,fieldLevels,prestige:0,
    resources:lootTotal(status.stock)>0?status.stock:{food:0,wood:0,stone:0,iron:0,gold:0},loyalty:{value:0,grievance:0,seconds:0}},
    time,{upgradeAcademy:true});
  return {state,site:{x:Math.floor(tile.x/CITY_SECTOR_SIZE),y:Math.floor(tile.y/CITY_SECTOR_SIZE),worldX:tile.x,worldY:tile.y,npc:tile.id}};
}
