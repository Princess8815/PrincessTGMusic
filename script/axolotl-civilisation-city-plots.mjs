import {normalizeTownPlan,PLAN_CELLS} from "./axolotl-civilisation-planner.mjs";
export const CITY_VERSION=16;
export const ACADEMY_VERSION=17;
export const HOUSE_CAPACITY=Object.freeze({base:5,perUpgrade:2});
export const HOUSING_GROWTH=Object.freeze({mansion:25,castle:60});
export const LEGACY_HOUSING_RESEARCH=Object.freeze(["house","homeExtensions","upperStories","bigHouse"]);
export const CITY_PAGE_SIZE=32;
export const MAX_CITY_INDEX=9_000_000;
export const CITY_WALL_INDEX=MAX_CITY_INDEX;
export const BARRACKS_CAP=10;
const catalog={
  townHall:["Town Hall","🏛","Government","Sets taxes and expands surveyed fields.",10,true],
  walls:["Walls","🧱","Military","Increases wall durability, defense capacity and defense tiers.",10,true],
  hut:["Hut","🛖","Housing","+1 base housing per Hut.",10,true],
  house:["House","🏠","Housing","+5 base capacity for a new House; +2 per upgrade. Housing research can add more.",10,true],
  bigHouse:["Big House","🏘","Housing","+10 base housing per Big House.",10,true],
  mansion:["Mansion","🏡","Housing","+25 base housing. Requires Town Hall 3 and a Big House 2.",10],
  castle:["Castle","🏰","Housing","+60 base housing. Requires Town Hall 5, a Mansion 3, and Walls 3.",10],
  barracks:["Barracks","⚔","Military","Each Barracks provides one queue. Its level unlocks higher-tier troops for that queue.",10,true],
  tavern:["Inn / Tavern","🍺","Government","Recruits heroes. Higher Inn levels offer higher starting levels, not necessarily better stats. Feasting Hall sets capacity.",10,true],
  feastingHall:["Feasting Hall","🍽","Government","Houses one hero per level, up to 10. Manage heroes and assignments here.",10,true],
  school:["Academy","📚","Economy","Uses resources to research new technologies. Higher levels unlock more research.",10,true],
  researchFacility:["Research Facility","🔬","Economy","Legacy building. New research takes place in the Academy.",10,false],
  storehouse:["Warehouse / Storehouse","📦","Economy","Adds 10% storage per building or upgrade, compounding.",10,true],
  marketplace:["Marketplace","⚖","Economy","Trade with NPC merchants. Shipments take 30 minutes, with one slot per Marketplace level.",10],
  rallyStation:["Rally Spot","🚩","Military","Adds 10,000 troops per march per level.",10,true],
  workshop:["Workshop","🔨","Military","Speeds up wall defense construction.",10,true],
  forge:["Forge","🔥","Military","Speeds up siege unit and Transporter training.",10],
  stable:["Stable","🐎","Military","Speeds up mounted troop training.",10],
  hospital:["Hospital","✚","Military","Adds 100 wounded troop beds per level.",Number.MAX_SAFE_INTEGER,true],
  beaconTower:["Observation Tower","🗼","Military","Level 5 reveals an incoming army estimate. Level 10 reveals the exact total and troop types.",10],
  embassy:["Embassy","🏰","Government","In Solo, level 1 lets you apply to alliances. Level 2 lets you found one. The leader’s Embassy level sets the size.",10],
  reliefStation:["Relief Station","✦","Government","Speeds up aid shipments sent from this city to NPC alliance members.",10],
};
export const CITY_CATALOG=Object.freeze(Object.fromEntries(Object.entries(catalog).map(([id,[label,icon,group,description,cap,opens]])=>[id,{label,icon,group,description,cap,opens}])));
export const STACKED_CITY=Object.freeze(["hut","house","bigHouse","school","researchFacility","storehouse","mansion","castle"]);
export const EXTRA_CITY=Object.freeze(["walls","feastingHall","marketplace","forge","stable","beaconTower","embassy","reliefStation"]);
export const isCityBuilding=id=>Object.hasOwn(CITY_CATALOG,id);
const count=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
export const cityLevel=(state,id)=>state.city?.levels?.[id]??0;
export const cityBarracks=state=>state.city?.barracks??[];
export const luxuryHomes=(state,id)=>state.city?.housing?.[id]??0;
export function highestCityPlot(state,id){
  if(!state.city)return 0;
  let level=firstCityPlot(state,id)===null?0:1;
  for(const row of Object.values(state.city.lots))if(row.id===id)level=Math.max(level,row.level);
  return level;
}
const baseAt=(base,index)=>{
  let start=0;
  for(const id of Object.keys(CITY_CATALOG)){
    const n=base[id]??0;
    if(index<start+n)return {id,level:1,...(id==="barracks"?{slot:index-start+1}:{})};
    start+=n;
  }
  return null;
};
const rawAt=(state,index)=>state.city.lots[index]??baseAt(state.city.base,index);
export function cityPlot(state,index){
  if(!state.city || !Number.isSafeInteger(index)||index<0||index>MAX_CITY_INDEX)return null;
  const row=rawAt(state,index), job=state.construction;
  const pending=job?.plot===index?{id:job.id,finishesAt:job.finishesAt,...(job.downgrade?{downgrade:true}:{})}:null;
  if(state.economyVersion>=ACADEMY_VERSION){
    if(index===CITY_WALL_INDEX){
      const level=cityLevel(state,"walls");
      return {index,...(level?{id:"walls",level}:{}),...(pending?{pending}:{})};
    }
    // Preserve numbering from old saves without keeping an indoor Walls lot.
    if(row?.id==="walls")return {index,...(pending&&pending.id!=="walls"?{pending}:{})};
  }
  if(!row)return {index,...(pending?{pending}:{})};
  const {id,slot}=row;
  const level=id==="barracks"?cityBarracks(state)[slot-1]:
    STACKED_CITY.includes(id)?row.level:EXTRA_CITY.includes(id)?cityLevel(state,id):state.buildings[id];
  return {index,id,level,slot,...(pending?{pending}:{})};
}
export function cityPlots(state,page){
  const first=page===0;
  const start=first?0:1+page*CITY_PAGE_SIZE;
  return Array.from({length:CITY_PAGE_SIZE+Number(first)},(_,i)=>cityPlot(state,start+i)??{index:start+i});
}
export function nextCityPlot(state){
  let index=Object.values(state.city.base).reduce((n,x)=>n+x,0);
  while(Object.hasOwn(state.city.lots,index))index++;
  return index;
}
export function firstCityPlot(state,id){
  if(id==="walls"&&state.economyVersion>=ACADEMY_VERSION)return cityLevel(state,id)?CITY_WALL_INDEX:null;
  let index=0;
  for(const key of Object.keys(CITY_CATALOG)){
    if(id===key&&(state.city.base[key]??0))return index;
    index+=state.city.base[key]??0;
  }
  const [key]=Object.entries(state.city.lots).find(([,lot])=>lot.id===id)??[];
  return key===undefined?null:Number(key);
}
export function restoreCity(raw,{huts,buildings,techLevels,perimeterWalls=false,uncappedHouse=false}){
  const legacy=!raw;
  const levelCap=id=>uncappedHouse&&id==="house"?Number.MAX_SAFE_INTEGER:10;
  const queues=legacy?Math.max(count(techLevels.garrisonNetwork,10),Number(!!techLevels.musterGrounds)):0;
  const barracks=legacy?Array(queues).fill(Math.max(1,count(techLevels.musterGrounds,10))):
    Array.isArray(raw.barracks)?Array.from(raw.barracks.slice(0,perimeterWalls?PLAN_CELLS:BARRACKS_CAP),n=>Math.max(1,count(n,10))):[];
  const levels=Object.fromEntries(EXTRA_CITY.map(id=>[id,legacy?(id==="walls"?count(techLevels.fortifications,10):0):count(raw.levels?.[id],10)]));
  const housing=Object.fromEntries(Object.keys(HOUSING_GROWTH).map(id=>[id,count(raw?.housing?.[id],1_000_259)]));
  const total=id=>id==="hut"?huts:Object.hasOwn(housing,id)?housing[id]:id==="barracks"?barracks.length:EXTRA_CITY.includes(id)?Number(levels[id]>0):
    STACKED_CITY.includes(id)?buildings[id]:Number(buildings[id]>0);
  const base=Object.fromEntries(Object.keys(CITY_CATALOG).map(id=>[id,legacy?total(id):count(raw.base?.[id],total(id))]));
  const city={base,lots:{},levels,barracks,housing,...(raw?.plan?{plan:normalizeTownPlan(raw.plan)}:{})};
  if(legacy)return city;
  const used={...base}, usedSlots=new Set(Array.from({length:base.barracks},(_,i)=>i+1));
  for(const [key,x] of Object.entries(raw.lots??{})){
    const i=Number(key);
    if(!Number.isSafeInteger(i)||i<0||i>MAX_CITY_INDEX||key!==String(i)||!isCityBuilding(x?.id))continue;
    if(perimeterWalls&&(x.id==="walls"||i===CITY_WALL_INDEX))continue;
    const prior=baseAt(base,i);
    if(prior&&!(perimeterWalls&&prior.id==="walls")){
      if(prior.id===x.id&&STACKED_CITY.includes(x.id)&&x.level>1)city.lots[i]={id:x.id,level:Math.max(1,count(x.level,levelCap(x.id)))};
      continue;
    }
    if(used[x.id]>=total(x.id))continue;
    if(x.id==="barracks"){
      const slot=count(x.slot,barracks.length);
      if(!slot||usedSlots.has(slot))continue;
      usedSlots.add(slot);
      city.lots[i]={id:x.id,level:1,slot};
    }else city.lots[i]={id:x.id,level:STACKED_CITY.includes(x.id)?Math.max(1,count(x.level,levelCap(x.id))):1};
    used[x.id]++;
  }
  // Import older or incomplete layouts without dropping counted buildings.
  let index=nextCityPlot({city});
  for(const id of Object.keys(CITY_CATALOG)){
    if(perimeterWalls&&id==="walls")continue;
    let missing=total(id)-used[id];
    if(!missing)continue;
    if(!Object.keys(city.lots).length){ base[id]+=missing; index+=missing; continue; }
    while(missing-->0&&index<=MAX_CITY_INDEX){
      while(Object.hasOwn(city.lots,index))index++;
      if(id==="barracks"){
        const slot=barracks.findIndex((_,i)=>!usedSlots.has(i+1))+1;
        usedSlots.add(slot);city.lots[index++]={id,level:1,slot};
      }else city.lots[index++]={id,level:1};
    }
  }
  return city;
}
const bonusesCache=new WeakMap();
export function cityUpgradeBonus(state,id){
  const lots=state.city?.lots;
  if(!lots||typeof lots!=="object")return 0;
  let totals=bonusesCache.get(lots);
  if(!totals){
    totals={};
    for(const row of Object.values(lots))if(STACKED_CITY.includes(row?.id))totals[row.id]=(totals[row.id]??0)+Math.max(0,count(row.level,10)-1);
    bonusesCache.set(lots,totals);
  }
  return totals[id]??0;
}
export function finishCityPlot(state,id,index){
  const before=cityPlot(state,index), city=state.city;
  if(state.economyVersion>=ACADEMY_VERSION&&id==="walls"&&index===CITY_WALL_INDEX){
    city.levels.walls++;
    return {existed:!!before.id,level:city.levels.walls};
  }
  if(!before.id){
    const slot=id==="barracks"?city.barracks.push(1):undefined;
    city.lots={...city.lots,[index]:{id,level:1,...(slot?{slot}:{})}};
  }else if(id==="barracks")city.barracks[before.slot-1]++;
  else if(STACKED_CITY.includes(id))city.lots={...city.lots,[index]:{id,level:before.level+1}};
  if(EXTRA_CITY.includes(id))city.levels[id]++;
  if(Object.hasOwn(HOUSING_GROWTH,id) && !before.id)city.housing[id]++;
  return {existed:!!before.id,level:cityPlot(state,index).level};
}
