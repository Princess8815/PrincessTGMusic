// Fixed Age II historic-city garrison counts. Wall strength, loyalty and recovery are tuned for Civilisation.
// Coordinates are fixed so map rendering, scouting and file restore share one source of truth.
const rings=Object.freeze({
  16:[[30,4],[21,21],[4,30]],
  14:[[69,9],[63,31],[50,49],[31,63],[9,69]],
  12:[[124,15],[118,42],[106,67],[88,88],[67,106],[42,118],[15,124]],
});
const descriptions={
  12:"Outer-ring fortress. Its entrenched garrison is the first ancient-city challenge.",
  14:"Middle-ring stronghold with a bigger garrison and heavier defenses.",
  16:"Inner-ring citadel, a heavily fortified approach to the Ancient Capital.",
  18:"The Ancient Capital at 0,0. Owning it completes the Solo campaign objective.",
};
const titles={12:"Ancient Fortress",14:"Ancient Stronghold",16:"Ancient Citadel",18:"Ancient Capital"};
function marker(level,x,y,index){
  const name=titles[level]+(level===18?"":" "+(index+1));
  return Object.freeze({id:"ancient-"+level+"-"+(index+1),kind:"ancient-city",level,x,y,region:1,name,label:name,description:descriptions[level],objective:level===18});
}
export const ANCIENT_CITIES=Object.freeze([marker(18,0,0,0),...[16,14,12].flatMap(level=>rings[level].map(([x,y],i)=>marker(level,x,y,i)))]);
export const ANCIENT_CAPITAL=ANCIENT_CITIES[0];
const byId=new Map(ANCIENT_CITIES.map(site=>[site.id,site]));
export const ancientCity=id=>byId.get(typeof id==="object"?id?.id:id)??null;
export const ancientTile=(x,y,region=1)=>region===1?ANCIENT_CITIES.find(site=>site.x===x&&site.y===y)??null:null;

const troops=["warrior","pikeman","swordsman","archer","cavalry","cataphract","ballista","batteringRam","catapult"];
const forts=["trap","abatis","archerTower","rollingLog","trebuchet"];
const base=Object.freeze({
  12:{pool:[1120000,162666,42807,108404,14640],wallHp:24500,tech:6,depletion:19},
  14:{pool:[2800000,406666,171288,271111,36600],wallHp:43500,tech:7,depletion:17},
  16:{pool:[7000000,1016665,428070,677777,91500],wallHp:78000,tech:8,depletion:15},
  18:{pool:[14000000,2033330,856140,1355555,183000],wallHp:132000,tech:10,depletion:13},
});
const historicalForts=[22000,11000,6666,6000,5000];
const variants=[
  ["pikeman","cavalry","ballista"],["swordsman","cataphract","batteringRam"],["pikeman","cataphract","catapult"],
  ["swordsman","cavalry","ballista"],["pikeman","cavalry","batteringRam"],["swordsman","cataphract","catapult"],
];
function profile(site){
  const b=base[site.level], [warrior,foot,archer,horse,siege]=b.pool;
  const ordinal=Number(site.id.split("-").at(-1))-1;
  const [footId,horseId,siegeId]=variants[ordinal%variants.length];
  const pool={warrior,archer,[footId]:foot,[horseId]:horse,[siegeId]:siege};
  return {...b,troops:troops.map(id=>pool[id]??0),forts:historicalForts};
}
// Major solo sieges must retain progress beyond several march round trips.
export const ANCIENT_RECOVERY_MS=8*60*60_000;
const toMap=(keys,values)=>Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
const bounded=(value,max,fallback)=>Number.isSafeInteger(value)?Math.max(0,Math.min(value,max)):fallback;
const nonnegative=(value,fallback=0)=>Number.isSafeInteger(value)&&value>=0?value:fallback;
const roster=(keys,raw,limits,fallback)=>Object.fromEntries(keys.map((key,i)=>[key,bounded(raw?.[key],limits[i],fallback[key])]));
const nowTime=value=>nonnegative(value,0);
function savedAncient(site,raw,at){
  const b=profile(site), fullTroops=toMap(troops,b.troops),fullForts=toMap(forts,b.forts);
  const captured=raw?.captured===true&&raw.loyalty===0;
  const unclaimed=!captured&&raw?.unclaimed===true&&raw.loyalty===0;
  const loyalty=captured||unclaimed?0:Math.max(1,bounded(raw?.loyalty,100,100));
  const rawAt=nonnegative(raw?.updatedAt,at);
  const nextRegenAt=nonnegative(raw?.nextRegenAt,at+ANCIENT_RECOVERY_MS);
  return {id:site.id,troops:captured?toMap(troops,troops.map(()=>0)):roster(troops,raw?.troops??raw?.defenders,b.troops,fullTroops),
    forts:captured?toMap(forts,forts.map(()=>0)):roster(forts,raw?.forts,b.forts,fullForts),
    wallHp:captured?0:bounded(raw?.wallHp,b.wallHp,b.wallHp),loyalty,captured,unclaimed,
    goalWon:captured&&site.objective,updatedAt:Math.min(at,rawAt),
    nextRegenAt:captured||unclaimed?null:Math.min(at+ANCIENT_RECOVERY_MS,nextRegenAt)};
}
export function restoreAncientRecord(site,raw,at=Date.now()){
  site=ancientCity(site);
  if(!site)return null;
  const now=nowTime(at),record=savedAncient(site,raw,now);
  if(record.captured||record.unclaimed||record.nextRegenAt>now)return record;
  const periods=Math.min(25,Math.floor((now-record.nextRegenAt)/ANCIENT_RECOVERY_MS)+1), b=profile(site);
  const recover=(recordMap,keys,maximum,fraction)=>Object.fromEntries(keys.map((id,i)=>[id,Math.min(maximum[i],recordMap[id]+Math.ceil(maximum[i]*fraction)*periods)]));
  return {...record,troops:recover(record.troops,troops,b.troops,.006),forts:recover(record.forts,forts,b.forts,.010),
    wallHp:Math.min(b.wallHp,record.wallHp+Math.ceil(b.wallHp*.035)*periods),loyalty:Math.min(100,record.loyalty+periods*2),
    updatedAt:now,nextRegenAt:record.nextRegenAt+(Math.floor((now-record.nextRegenAt)/ANCIENT_RECOVERY_MS)+1)*ANCIENT_RECOVERY_MS};
}
export function ancientDefense(site,record,at=Date.now()){
  site=ancientCity(site);
  if(!site)return null;
  const saved=restoreAncientRecord(site,record,at), level=base[site.level].tech;
  return {...saved,tech:{militaryTradition:level,ironWorking:level,archery:level,medicine:level,horsebackRiding:level,metalCasting:level}};
}
export function ancientAssault(site,prior,result,at=Date.now()){
  site=ancientCity(site);
  if(!site)return null;
  const now=nowTime(at),current=restoreAncientRecord(site,prior,now);
  if(current.captured||!result)return current;
  const b=profile(site);
  const won=result.won===true;
  const destroyed=won?toMap(troops,troops.map(()=>0)):roster(troops,result.defenders,b.troops,current.troops);
  const fortState=won?toMap(forts,forts.map(()=>0)):roster(forts,result.forts,b.forts,current.forts);
  const loyalty=won?Math.max(0,current.loyalty-b.depletion):current.loyalty;
  const captured=won&&loyalty===0&&result.allowCapture!==false,unclaimed=loyalty===0&&!captured;
  return {...current,troops:destroyed,forts:fortState,wallHp:won?0:bounded(result.wallHp,b.wallHp,current.wallHp),loyalty,captured,unclaimed,
    goalWon:captured&&site.objective,updatedAt:now,nextRegenAt:captured||unclaimed?null:current.nextRegenAt};
}
