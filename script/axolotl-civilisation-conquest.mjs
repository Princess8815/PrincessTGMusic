import {CITY_CATALOG,STACKED_CITY,EXTRA_CITY,HOUSING_GROWTH} from "./axolotl-civilisation-city-plots.mjs";
import {FIELD_BUILDINGS} from "./axolotl-civilisation-town-hall.mjs";
import {hallCells,PLAN_CELLS} from "./axolotl-civilisation-planner.mjs";
import {restoreCivilisation} from "./axolotl-civilisation-core.mjs";
import {BARBARIAN_CITIES,BARBARIAN_RECOVERY_TICK_MS} from "./axolotl-civilisation-barbarian-cities.mjs";
import {barbarianCityStatus,lootTotal} from "./axolotl-civilisation-expeditions.mjs";
import {battleTile,worldCity,CITY_SECTOR_SIZE} from "./axolotl-civilisation-world-map.mjs";
import {cityGoal} from "./axolotl-civilisation-empire.mjs";
import {medalName} from "./axolotl-civilisation-medals.mjs";

const PLAN={hall:2,roads:[0,1,7,8,14,15,16,17,18,19,20]};
export const BARBARIAN_CITY_PLOTS=32;
const STRUCTURES=Object.keys(CITY_CATALOG).filter(id=>!["townHall","researchFacility"].includes(id));

export function conquestCheck({state,empire,totals,roster,place,target,time}){
  const tile=battleTile(target?.x,target?.y);
  if(tile?.kind!=="barbarian")return null;
  const status=barbarianCityStatus(state,tile,time);
  const goal=cityGoal(empire.cities.length+1);
  const report=state.expeditions?.lastBattle;
  const home=worldCity(place),region=place.region??1;
  const captured=roster.some(city=>city.region===region&&worldCity(city).x===tile.x&&worldCity(city).y===tile.y);
  const raidConfirmed=report?.won===true&&report.homeAt>0&&report.homeAt<=time&&report.route?.fromX===home.x&&report.route?.fromY===home.y&&
    report.route.toX===tile.x&&report.route.toY===tile.y;
  const breach=state.expeditions?.barbarians?.[tile.id];
  const zeroOnVictory=raidConfirmed&&breach?.loyaltyAt===report.at&&breach.loyalty?.value===0&&!report.wallAfter&&!Object.values(report.enemyAfter??{}).some(Boolean)&&time<report.homeAt+BARBARIAN_RECOVERY_TICK_MS;
  const reason=captured?"You already own this city.":state.expeditions.march?"Wait for your army to return.":
    !zeroOnVictory?(status.loyalty.value>0?"Defeat the garrison and keep winning raids until Loyalty reaches 0%.":"Win another raid here and claim within six minutes of your army returning."):
    totals.prestige<goal.prestige||empire.medals[goal.medalTier]<goal.medals?
      "Expansion requires "+goal.prestige.toLocaleString("en-US")+" Prestige and "+goal.medals+" "+medalName(goal.medalTier,goal.medals)+".":"";
  return {allowed:!reason,reason,goal,tile,status};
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
  const city={base:{townHall:1},lots:{},levels:{},barracks:[level],housing:{},plan:PLAN};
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
