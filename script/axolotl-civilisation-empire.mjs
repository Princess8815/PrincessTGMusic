import {canOccupySoloSlot,soloCityCapacity,soloExpansionQuote} from "./axolotl-civilisation-expansion.mjs?v=classic-parity-1";
import {normalizePortableCampaignReceipts,normalizeSoloItems} from "./axolotl-civilisation-portable-shop.mjs?v=classic-parity-1";
import {MEDAL_TIERS,normalizeMedals,grantMedal,medalDropTier,medalName} from "./axolotl-civilisation-medals.mjs?v=1";
import {ancientCity} from "./axolotl-civilisation-ancient.mjs";
import {battleTile,resourceTile,worldCity,worldCoordinate,terrainAt,legacyTerrainAt,barbarianTile,CITY_SECTOR_SIZE,CITY_SECTORS} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";
const int=(value,otherwise=0)=>Number.isSafeInteger(value)&&value>=0?value:otherwise;
export const CAPITAL={id:1,label:"City 1",x:16,y:16,region:1};
function canonicalAncient(site){
  const marker=ancientCity(site.ancient);
  return marker&&site.region===marker.region&&site.worldX===marker.x&&site.worldY===marker.y&&
    Math.floor(marker.x/CITY_SECTOR_SIZE)===site.x&&Math.floor(marker.y/CITY_SECTOR_SIZE)===site.y?marker:null;
}
function canonicalSettlement(site){
  const {x,y,worldX,worldY}=site;
  return site.settlement===true&&worldCoordinate(worldX)&&worldCoordinate(worldY)&&
    Math.floor(worldX/CITY_SECTOR_SIZE)===x&&Math.floor(worldY/CITY_SECTOR_SIZE)===y&&
    !battleTile(worldX,worldY)&&(terrainAt(worldX,worldY)==="plains"||legacyTerrainAt(worldX,worldY)==="plains");
}
export const DAILY_IDS=["build","fields","research","train","campaign","gather"];
const keys=["build","fields","research","train","campaign","gather"];
const positiveRecord=(source,keys)=>Object.fromEntries(keys.map(key=>[key,int(source?.[key])]));
export function restoreEmpire(raw,{solo=false}={}){
  const list=Array.isArray(raw?.cities)?raw.cities:[];
  const cities=[];
  for(const item of list){
    const id=cities.length+2;
    if(!item||item.id!==id||!item.state||typeof item.state!=="object"||Array.isArray(item.state)||
      !Number.isInteger(item.x)||item.x<0||item.x>=CITY_SECTORS||!Number.isInteger(item.y)||item.y<0||item.y>=CITY_SECTORS||!int(item.region))break;
    const npc=battleTile(item.worldX,item.worldY);
    const conquered=npc?.kind==="barbarian"&&npc.id===item.npc, historic=canonicalAncient(item);
    cities.push({id,label:"City "+id,x:item.x,y:item.y,region:item.region,state:item.state,...(historic?{ancient:historic.id,worldX:historic.x,worldY:historic.y}:conquered?{npc:item.npc,worldX:npc.x,worldY:npc.y}:canonicalSettlement(item)?{settlement:true,worldX:item.worldX,worldY:item.worldY,...(Number.isInteger(item.plainLevel)&&item.plainLevel>=1&&item.plainLevel<=10?{plainLevel:item.plainLevel}:{})}:{})});
  }
  const seen={};
  for(let id=1;id<=cities.length+1;id++){
    const entry=raw?.seen?.[id];if(entry)seen[id]={battle:int(entry.battle),resource:int(entry.resource)};
  }
  const sieges=Object.fromEntries(Object.entries(raw?.sieges??{}).filter(([region,data])=>/^[1-9]\d*$/.test(region)&&data&&typeof data==="object").map(([region,data])=>[region,Object.fromEntries(Object.entries(data).filter(([id,row])=>barbarianTile(id)&&row&&typeof row==="object"))]));
  const d=raw?.daily,day=typeof d?.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d.day)?d.day:"";
  return {cities,...(solo||Number.isSafeInteger(raw?.cityCapacity)?{cityCapacity:soloCityCapacity({...raw,cities})}:{}),active:Math.min(cities.length+1,Math.max(1,int(raw?.active,1))),medals:normalizeMedals(raw?.medals),builderScripts:int(raw?.builderScripts),...(int(raw?.dynamite)?{dynamite:int(raw.dynamite)}:{}),
    ...(raw?.portableShopReceipts||raw?.builderScriptReceipts?{portableShopReceipts:normalizePortableCampaignReceipts([...(Array.isArray(raw.portableShopReceipts)?raw.portableShopReceipts:[]),...(Array.isArray(raw.builderScriptReceipts)?raw.builderScriptReceipts:[])])}:{}),
    ...(raw?.soloItems?{soloItems:normalizeSoloItems(raw.soloItems)}:{}),
    ...(int(raw?.soloBoostUntil)?{soloBoostUntil:int(raw.soloBoostUntil)}:{}),
    ...(int(raw?.tradeExpress)?{tradeExpress:int(raw.tradeExpress)}:{}),
    claims:Array.isArray(raw?.claims)?[...new Set(raw.claims.filter(value=>typeof value==="string"&&/^[a-z][a-z-]{0,31}$/.test(value)))]:[],
    ...(Array.isArray(raw?.achievements)?{achievements:[...new Set(raw.achievements.filter(id=>typeof id==="string"&&/^[a-z][a-z-]{0,47}$/.test(id)))].slice(0,100)}:{}),
    ...(Array.isArray(raw?.dungeonClears)?{dungeonClears:[...new Set(raw.dungeonClears.filter(n=>Number.isInteger(n)&&n>=1&&n<=10))].sort((a,b)=>a-b)}:{}),
    tutorial:["new","dismissed","complete"].includes(raw?.tutorial)?raw.tutorial:"new",seen,
    sieges,daily:{day,counts:positiveRecord(d?.counts,keys),scriptAwarded:d?.scriptAwarded===true,claims:DAILY_IDS.filter(id=>d?.claims?.includes?.(id))}};
}
export const cityGoal=count=>{
  const n=Math.max(1,int(count,1));
  return {prestige:Math.min(Number.MAX_SAFE_INTEGER,100+150*(n-1)*n),medals:Math.min(Number.MAX_SAFE_INTEGER,n*(n+1)),medalTier:MEDAL_TIERS[Math.min(n-1,MEDAL_TIERS.length-1)],...(n===2?{townHall:5}:{})};
};
export function citySlot(empire,totals){
  if(Number.isSafeInteger(empire?.cityCapacity)){
    const quote=soloExpansionQuote(empire,totals), available=canOccupySoloSlot(empire);
    return {goal:quote.goal,available,requirements:available?[]:[quote.maxed?"The 12-city Solo limit has been reached.":"Unlock a city slot manually beside the city selector."]};
  }
  const goal=cityGoal((empire?.cities?.length??0)+1), requirements=[];
  if(goal.townHall&&!(totals?.townHall>=goal.townHall))requirements.push("Town Hall "+goal.townHall);
  if(!(totals?.prestige>=goal.prestige))requirements.push(goal.prestige.toLocaleString("en-US")+" Prestige");
  if(!((empire?.medals?.[goal.medalTier]??0)>=goal.medals))requirements.push(goal.medals+" "+medalName(goal.medalTier,goal.medals));
  return {goal,requirements,available:!!empire&&!requirements.length};
}
export const dailyTaskCount=level=>Math.floor(Math.max(1,int(level,1))/2)+1;
export function localDay(time){
  const d=new Date(time);
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
}
export function startDay(empire,time){
  const day=localDay(time);
  if(empire.daily.day===day)return false;
  empire.daily={day,counts:positiveRecord(null,keys),scriptAwarded:false,claims:[]};return true;
}
export function recordDaily(empire,events,time){
  let changed=startDay(empire,time);
  for(const key of keys){
    const n=int(events?.[key]);
    if(n){changed=true;empire.daily.counts[key]=Math.min(Number.MAX_SAFE_INTEGER,empire.daily.counts[key]+n);}
  }
  return changed;
}
export function empireTotals(empire,activeState,capitalRaw){
  const states=[empire.active===1?activeState:capitalRaw,...empire.cities.map(city=>empire.active===city.id?activeState:city.state)];
  return {prestige:states.reduce((sum,city)=>Math.min(Number.MAX_SAFE_INTEGER,sum+int(city?.prestige)),0),
    townHall:Math.max(1,...states.map(city=>int(city?.buildings?.townHall)))};
}
export function cityRoster(empire,home=CAPITAL){
  return [{...CAPITAL,x:home?.x??16,y:home?.y??16,region:home?.region??1,...(home?.worldX!=null?{worldX:home.worldX,worldY:home.worldY,npc:home.npc,ancient:home.ancient,settlement:home.settlement,plainLevel:home.plainLevel}:{})},...empire.cities];
}
export function nextCitySite(empire,home=CAPITAL){
  const used=new Set(cityRoster(empire,home).map(city=>[city.region,city.x,city.y].join(",")));
  // Frontier regions reuse the map dimensions, not another city's territory or save.
  const possible=[];
  for(let y=0;y<CITY_SECTORS;y++)for(let x=0;x<CITY_SECTORS;x++){
    const world=worldCity({x,y});
    if(battleTile(world.x,world.y)||resourceTile(world.x,world.y)?.type!=="plains")continue;
    possible.push({x,y});
  }
  possible.sort((a,b)=>(a.x-home.x)**2+(a.y-home.y)**2-((b.x-home.x)**2+(b.y-home.y)**2)||a.y-b.y||a.x-b.x);
  if(!possible.length)return null;
  for(let region=1;;region++){
    for(const site of possible)if(!used.has([region,site.x,site.y].join(",")))return {...site,region};
  }
}
export function addEmpireCity(empire,state,totals,home=CAPITAL,conquered=null){
  const {goal,available}=citySlot(empire,totals);
  if(!state||!available)return null;
  const canonical=conquered&&battleTile(conquered.worldX,conquered.worldY);
  if(conquered){
    if(conquered.ancient?!canonicalAncient(conquered):conquered.settlement===true?!canonicalSettlement(conquered):(canonical?.kind!=="barbarian"||canonical.id!==conquered.npc))return null;
    if(cityRoster(empire,home).some(city=>city.region===conquered.region&&worldCity(city).x===conquered.worldX&&worldCity(city).y===conquered.worldY))return null;
  }
  const site=conquered??nextCitySite(empire,home);
  if(!site)return null;
  const id=empire.cities.length+2, city={...site,id,label:"City "+id,state};
  if(!Number.isSafeInteger(empire.cityCapacity))empire.medals[goal.medalTier]-=goal.medals;
  empire.cities.push(city);empire.active=id;
  return city;
}
function chance(source,cityId,report){
  let h=2166136261;
  const route=report.route;
  for(const letter of [source,cityId,report.at,route?.toX,route?.toY].join(":"))h=Math.imul(h^letter.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)%10000;
}
export function observeMedals(empire,state,time,id=empire.active){
  const seen=empire.seen[id]??{battle:0,resource:0};
  const battle=state?.expeditions?.lastBattle, gathered=state?.expeditions?.lastResource;
  let changed=false,builderScripts=0;
  const tiers=[];
  function earn(source,level,report){
    const tier=medalDropTier(level,chance(source+":tier",id,report));
    if(tier&&grantMedal(empire,tier))tiers.push(tier);
  }
  if(battle?.route&&battle.homeAt>0&&battle.homeAt<=time&&battle.at>seen.battle){
    changed=true;seen.battle=battle.at;
    const tile=battleTile(battle.route.toX,battle.route.toY);
    if(state.classicResources&&tile?.kind==="barbarian"&&tile.level===10&&battle.won&&battle.rounds>0&&battle.buildersScript===true){
      const previous=int(empire.builderScripts);
      empire.builderScripts=Math.min(Number.MAX_SAFE_INTEGER,previous+1);
      builderScripts=empire.builderScripts-previous;
    }
    if(tile?.kind==="barbarian"&&battle.won&&battle.rounds>0&&chance("battle",id,battle)<600+tile.level*30)earn("battle",tile.level,battle);
  }
  if(gathered?.completedAt>0&&gathered.at>seen.resource){
    changed=true;seen.resource=gathered.at;
    const amount=typeof gathered.loot==="number"?gathered.loot:Object.values(gathered.loot??{}).reduce((sum,n)=>sum+n,0);
    if(amount>0&&chance("resource",id,gathered)<150+int(gathered.level)*12)earn("resource",gathered.level,gathered);
  }
  if(changed)empire.seen[id]=seen;
  return {changed,found:tiers.length,tiers,...(builderScripts?{builderScripts}:{})};
}
