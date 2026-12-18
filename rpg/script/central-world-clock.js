import {START_DATE} from "./calendar.js?v=central-1";
export const WORLD_ZONE="America/Chicago";
const FIELD_NAMES=["year","month","day","hour","minute"];
const wallDate=new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn",{timeZone:WORLD_ZONE,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const civilFromParts=(parts)=>Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute);
export function centralCivilMinute(timestamp=Date.now()){
 const fields=Object.fromEntries(wallDate.formatToParts(timestamp).filter(p=>FIELD_NAMES.includes(p.type)).map(p=>[p.type,Number(p.value)]));
 return (civilFromParts(fields)-START_DATE)/60000;
}
let sample=null,pending=null,utcMinute=null,civilMinute;
export function worldTimestamp(){return sample?sample.utc+performance.now()-sample.mono:Date.now();}
// The fast saved activity clock never determines public date, light, weather or catches.
export function worldMinute(game){
 if(Number.isSafeInteger(game?.worldTime))return game.worldTime;
 const now=worldTimestamp(),minute=Math.floor(now/60000);
 if(utcMinute!==minute){utcMinute=minute;civilMinute=centralCivilMinute(now);}
 return civilMinute;
}
export function syncCentralClock({force=false}={}){
 if(pending)return pending;
 if(!force&&sample&&performance.now()-sample.mono<9*60000)return Promise.resolve();
 const before=performance.now(),url=new URL(import.meta.url),abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),3500);
 url.searchParams.set("world-clock",String(Date.now()));
 return pending=fetch(url,{method:"HEAD",cache:"no-store",signal:abort.signal}).then(r=>{
  const received=performance.now(),date=Date.parse(r.headers.get("date")??"");
  if(r.ok&&Number.isFinite(date))sample={utc:date+500+(received-before)/2,mono:received};
 }).catch(()=>{}).finally(()=>{clearTimeout(timeout);pending=null;});
}
