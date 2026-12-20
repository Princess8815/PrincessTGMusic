import {BARBARIAN_CITIES,BARBARIAN_RECOVERY_TICK_MS,NPC_LOYALTY_RECOVERY,applyBarbarianSiege} from "./axolotl-civilisation-barbarian-cities.mjs?v=classic-parity-1";
import {CITY_SECTOR_SIZE,CITY_SECTORS,WORLD_SIZE,resourceTile,legacyResourceTile,worldCity,worldCoordinate} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";

const HOLD=BARBARIAN_RECOVERY_TICK_MS;
const tier=value=>Number.isSafeInteger(value)&&value>=1&&value<=10?value:0;
const bounded=(value,max,fallback)=>Number.isSafeInteger(value)?Math.max(0,Math.min(value,max)):fallback;
const clock=(value,fallback)=>Number.isSafeInteger(value)&&value>=0?value:fallback;
const own=(input,key)=>Object.hasOwn(input??{},key);
const absolute=(raw)=>Number.isInteger(raw?.x)&&raw.x>=0&&raw.x<CITY_SECTORS&&Number.isInteger(raw?.y)&&raw.y>=0&&raw.y<CITY_SECTORS?worldCity(raw):null;
const byProfile=(raw,standards,prior=standards)=>Object.fromEntries(Object.entries(standards).map(([id,max])=>[id,bounded(raw?.[id],max,prior[id]??0)]));
const empty=stock=>Object.fromEntries(Object.keys(stock).map(id=>[id,0]));
const refill=(value,max,steps)=>Math.min(max,value+Math.floor(max*steps/10));
const grow=(values,maximum,steps)=>Object.fromEntries(Object.entries(maximum).map(([id,max])=>[id,refill(values[id],max,steps)]));

function siteMarker(site){
  const exactX=site?.worldX,exactY=site?.worldY;
  const hasExact=own(site,"worldX")||own(site,"worldY");
  const point=worldCoordinate(exactX)&&worldCoordinate(exactY)?{x:exactX,y:exactY}:hasExact?null:absolute(site);
  if(!point||!Number.isSafeInteger(site?.region)||site.region<1)return null;
  const sentinel=point.x===WORLD_SIZE-1&&point.y===WORLD_SIZE-1?{worldX:0,worldY:0}:{worldX:WORLD_SIZE-1,worldY:WORLD_SIZE-1};
  const modern=resourceTile(point.x,point.y,sentinel);
  const plains=modern?.type==="plains"?modern:legacyResourceTile(point.x,point.y,sentinel);
  if(plains?.type!=="plains")return null;
  const level=tier(site.plainLevel)||plains.level;
  const id="abandoned-"+site.region+"-"+point.x+"-"+point.y;
  const name="Barbarian City";
  return {id,kind:"abandoned-city",relation:"barbarian",label:name+" Level "+level,name,level,plainLevel:level,
    ...point,worldX:point.x,worldY:point.y,region:site.region,
    sectorX:Math.floor(point.x/CITY_SECTOR_SIZE),sectorY:Math.floor(point.y/CITY_SECTOR_SIZE),
    description:"A level "+level+" Barbarian city formed when a settlement on these Plains was abandoned."};
}
export function abandonedCity(site,{now=Date.now()}={}){
  const marker=siteMarker(site);
  if(!marker)return null;
  const at=clock(now,0), profile=BARBARIAN_CITIES[marker.level-1];
  return {...marker,troops:{...profile.troops},wallHp:profile.wallHp,forts:{...profile.forts},
    loyalty:100,grievance:0,captured:false,unclaimed:false,updatedAt:at,nextRecoveryAt:at+HOLD};
}

export function restoreAbandonedRecord(record,at=Date.now()){
  const now=clock(at,0), fresh=abandonedCity(record,{now});
  if(!fresh||(own(record,"id")&&record.kind==="abandoned-city"&&record.id!==fresh.id))return null;
  const profile=BARBARIAN_CITIES[fresh.level-1];
  const pinned=record?.loyalty===0, captured=pinned&&record.captured===true, unclaimed=pinned&&!captured;
  const updatedAt=Math.min(now,clock(record?.updatedAt,now));
  const nextRecoveryAt=Math.min(now+HOLD,clock(record?.nextRecoveryAt,updatedAt+HOLD));
  const saved={...fresh,
    troops:captured||unclaimed?empty(profile.troops):byProfile(record?.troops,profile.troops),
    forts:captured||unclaimed?empty(profile.forts):byProfile(record?.forts,profile.forts),
    wallHp:captured||unclaimed?0:bounded(record?.wallHp,profile.wallHp,profile.wallHp),
    loyalty:pinned?0:bounded(record?.loyalty,100,100),grievance:bounded(record?.grievance,100,0),
    updatedAt,nextRecoveryAt:captured||unclaimed?null:nextRecoveryAt,captured,unclaimed};
  if(captured||unclaimed||nextRecoveryAt>now)return saved;
  const periods=Math.floor((now-nextRecoveryAt)/HOLD)+1, steps=Math.min(100,periods);
  return {...saved,troops:grow(saved.troops,profile.troops,steps),forts:grow(saved.forts,profile.forts,steps),
    wallHp:refill(saved.wallHp,profile.wallHp,steps),loyalty:Math.min(100,saved.loyalty+steps*NPC_LOYALTY_RECOVERY),
    grievance:Math.max(0,saved.grievance-steps),updatedAt:now,nextRecoveryAt:nextRecoveryAt+periods*HOLD};
}

export function abandonedDefense(record,at=Date.now()){
  const current=restoreAbandonedRecord(record,at);
  return current?{...current,tech:{...BARBARIAN_CITIES[current.level-1].tech}}:null;
}

export function abandonedAssault(record,battleResult,at=Date.now()){
  const now=clock(at,0),current=restoreAbandonedRecord(record,now);
  if(!current||current.captured||!battleResult)return current;
  const profile=BARBARIAN_CITIES[current.level-1], won=battleResult.won===true;
  const loyalty={value:current.loyalty,grievance:current.grievance,seconds:0};
  if(won)applyBarbarianSiege(loyalty);
  const captured=won&&loyalty.value===0&&battleResult.allowCapture!==false, unclaimed=loyalty.value===0&&!captured;
  return {...current,
    troops:won?empty(profile.troops):byProfile(battleResult.defenders,profile.troops,current.troops),
    forts:won?empty(profile.forts):byProfile(battleResult.forts,profile.forts,current.forts),
    wallHp:won?0:bounded(battleResult.wallHp,profile.wallHp,current.wallHp),
    loyalty:loyalty.value,grievance:loyalty.grievance,captured,unclaimed,
    updatedAt:now,nextRecoveryAt:captured||unclaimed?null:current.nextRecoveryAt};
}
