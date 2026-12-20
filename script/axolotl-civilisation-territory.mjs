import {RESOURCE_TERRAINS,resourceTile,legacyResourceTile,worldCoordinate,WORLD_SIZE} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";

// Static descriptors shared by rules, previews, and mission resolution.
export const TERRITORY_TERRAINS=Object.freeze(Object.fromEntries(
  Object.entries(RESOURCE_TERRAINS).map(([type,info])=>[type,Object.freeze({
    label:info.label,resource:info.resource,
  })])));
const validRegion=n=>Number.isSafeInteger(n)&&n>=1;
const validOwner=n=>(Number.isSafeInteger(n)&&n>=1)||(typeof n==="string"&&/^[A-Za-z0-9-]{1,80}$/.test(n));
const validTime=n=>Number.isSafeInteger(n)&&n>=0;
const validLevel=n=>Number.isInteger(n)&&n>=1&&n<=10;
export const TERRITORY_LEVEL_PERIOD_MS=24*60*60*1000;
const isRecord=n=>n!==null&&typeof n==="object"&&!Array.isArray(n);
export function territoryKey(region,x,y){
  return validRegion(region)&&worldCoordinate(x)&&worldCoordinate(y)?region+":"+x+":"+y:null;
}
// Without a city, the coordinate is independent of which settlement currently
// owns it. For previews, resourceTile excludes the exact supplied city.
function underlyingTile(x,y,place,legacy=false){
  return (legacy?legacyResourceTile:resourceTile)(x,y,place??{worldX:x===0?WORLD_SIZE-1:0,worldY:y});
}
const roundInt=(n,m)=>Math.max(0,Math.floor(n*m));
const guards=(tile,region)=>{
  const {x,y,level,type}=tile;
  const scatter=(Math.imul(x+1,1103515245)^Math.imul(y+1,3367900313)^Math.imul(region,668265263))>>>0;
  const local=1+(scatter%5)*.06;
  const troops={warrior:roundInt(5*level**2,local)};
  if(level>=2)troops.pikeman=roundInt(3*(level-1)**2,type==="plains"||type==="grassland"?1.45:local);
  if(level>=3)troops.swordsman=roundInt(2*(level-2)**2,type==="hills"||type==="desert"?1.45:local);
  if(level>=4)troops.archer=roundInt(2*(level-3)**2,type==="forest"||type==="lake"?1.6:local);
  if(level>=6)troops.cavalry=roundInt((level-5)**2,type==="plains"?1.5:local);
  if(level>=8)troops.cataphract=roundInt((level-7)**2,type==="hills"?1.5:local);
  return troops;
};

function seededLevel(tile,key,seed){
  if((typeof seed!=="string"&&typeof seed!=="number")||seed==="")return tile.level;
  let hash=2166136261;
  for(const char of String(seed)+":"+key)hash=Math.imul(hash^char.codePointAt(0),16777619);
  hash=Math.imul(hash^(hash>>>16),0x85ebca6b);
  hash=Math.imul(hash^(hash>>>13),0xc2b2ae35);
  return 1+((hash^(hash>>>16))>>>0)%10;
}
function currentLevel(tile,key,{now,cycleStartedAt,holding,seed}){
  // Only records for this tile can influence its level.
  const row=isRecord(holding)&&(!("region" in holding)||territoryKey(holding.region,holding.x,holding.y)===key)?holding:null;
  const historical=validLevel(row?.level)?row.level:tile.level;
  if(validOwner(row?.owner))return historical;
  const vacant=row?.owner===null&&validTime(row.vacatedAt);
  const base=vacant?historical:seededLevel(tile,key,seed);
  const start=vacant?row.vacatedAt:cycleStartedAt;
  if(!validTime(now)||!validTime(start)||now<=start)return base;
  const days=Math.floor((now-start)/TERRITORY_LEVEL_PERIOD_MS);
  return 1+(base-1+days)%10;
}

export function territoryTile(x,y,place,options={}){
  const region=place?.region??1, key=territoryKey(region,x,y), base=key&&(underlyingTile(x,y,place)??(options.holding?.terrain?underlyingTile(x,y,place,true):null));
  const type=base&&(TERRITORY_TERRAINS[options.holding?.terrain]?.resource?options.holding.terrain:base.type);
  const tile=base&&{...base,type};
  const profile=tile&&TERRITORY_TERRAINS[tile.type];
  if(!profile)return null;
  const level=currentLevel(tile,key,options);
  return {...tile,...profile,key,kind:"territory",region,level,bonus:profile.resource?level/100:0,
    troops:profile.resource?guards({...tile,level},region):{},tech:{},forts:{},wallHp:0};
}

export function restoreTerritoryHoldings(raw,{legacy=false}={}){
  if(!isRecord(raw))return {};
  const restored={};
  for(const [key,row] of Object.entries(raw)){
    if(!isRecord(row))continue;
    const {region,x,y,owner,acquiredAt,vacatedAt}=row;
    if(key!==territoryKey(region,x,y))continue;
    const tile=underlyingTile(x,y,undefined,legacy), terrain=row.terrain??tile?.type;
    if(!TERRITORY_TERRAINS[terrain]?.resource||(row.level!==undefined&&!validLevel(row.level)))continue;
    const level=row.level??tile?.level??1;
    const biome=(legacy||row.terrain)?{terrain}:{};
    if(validOwner(owner)&&validTime(acquiredAt))restored[key]={region,x,y,owner,level,acquiredAt,...biome};
    else if(owner===null&&validTime(vacatedAt))restored[key]={region,x,y,owner:null,level,vacatedAt,...biome};
  }
  return restored;
}

export function territoryBonuses(holdings,owner){
  const points={food:0,wood:0,stone:0,iron:0};
  if(!validOwner(owner)||!isRecord(holdings))return points;
  for(const [key,row] of Object.entries(holdings)){
    if(row?.owner!==owner||key!==territoryKey(row.region,row.x,row.y)||!validTime(row.acquiredAt))continue;
    const tile=underlyingTile(row.x,row.y);
    const resource=TERRITORY_TERRAINS[row.terrain??tile?.type]?.resource;
    if(resource)points[resource]+=validLevel(row.level)?row.level:tile.level;
  }
  for(const resource of Object.keys(points))points[resource]/=100;
  return points;
}
