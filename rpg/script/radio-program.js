// Shared broadcast schedule, independent of game time or a player's listening history.
export const STARLIGHT_STATION="starlight-radio";
export const STARLIGHT_EPISODE=Object.freeze({"path":"starlight-show-ep-1","title":"The Starlight Show · Episode 1","program":true,"durationSeconds":3634.896,"url":"https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/rpg-radio%2Fstarlight-show-ep-1.mp3?alt=media&token=eda9cd3a-ea9c-4bfa-9655-c62a75c1cc91"});
export const STARLIGHT_SCHEDULE="Daily at 7:00 p.m. Central";
const hour=19, zone="America/Chicago", day=86400000, audioHost="https://firebasestorage.googleapis.com";
const central=new Intl.DateTimeFormat("en-US",{timeZone:zone,year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric",hourCycle:"h23"});
const localDate=ms=>Object.fromEntries(central.formatToParts(ms).map(p=>[p.type,Number(p.value)]));
let windowCache,serverClock=null,clockRequest;
function broadcastAt(calendarDate){
 const d=new Date(calendarDate),wall=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),hour);
 let guess=wall+6*3600000;
 for(let i=0;i<2;i++){const p=localDate(guess);guess+=wall-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);}
 return guess;
}
export function starlightAiring(now,program=STARLIGHT_EPISODE){
 if(!(Number.isFinite(now)&&Number.isFinite(program?.durationSeconds)&&program.durationSeconds>0))return null;
 if(!windowCache||now<windowCache.start||now>=windowCache.next){
  const p=localDate(now),date=Date.UTC(p.year,p.month-1,p.day),start=broadcastAt(date);
  windowCache=now>=start?{start,next:broadcastAt(date+day)}:{start:broadcastAt(date-day),next:start};
 }
 const {start,next}=windowCache,end=start+program.durationSeconds*1000;
 return {start,end,next,live:now>=start&&now<end,offsetSeconds:Math.max(0,(now-start)/1000)};
}
export function broadcastTime(){
 return serverClock?serverClock.time+performance.now()-serverClock.sample:Date.now();
}
export function syncStarlightClock(){
 if(clockRequest)return clockRequest;
 if(serverClock&&performance.now()-serverClock.sample<600000)return Promise.resolve();
 const endpoint=new URL("./radio-program.js",import.meta.url);
 endpoint.searchParams.set("rf-clock",String(Date.now()));
 const before=performance.now(),abort=new AbortController(),timer=setTimeout(()=>abort.abort(),3500);
 return clockRequest=fetch(endpoint,{method:"HEAD",cache:"no-store",signal:abort.signal}).then(r=>{
  const received=performance.now(),stamp=Date.parse(r.headers.get("date")??"");
  if(r.ok&&Number.isFinite(stamp))serverClock={time:stamp+500+(received-before)/2,sample:received};
 }).catch(()=>{}).finally(()=>{clearTimeout(timer);clockRequest=null;});
}
export function addStarlightRadio(stations,program=STARLIGHT_EPISODE){
 if(!starlightProgramUrl(program)||!program.title||!Number.isFinite(program.durationSeconds)||program.durationSeconds<=0)return stations;
 const songs=stations.find(s=>s.id==="mix")?.tracks;
 if(!songs?.length)return stations;
 return [...stations,{id:STARLIGHT_STATION,label:"Starlight Radio (Music & Shows)",tracks:songs,program}];
}
export function starlightProgramUrl(track){
 if(track?.program!==true||!track.url)return null;
 try{const u=new URL(track.url);return u.origin===audioHost&&u.pathname.startsWith("/v0/b/music-and-poetry.firebasestorage.app/o/")&&u.searchParams.get("alt")==="media"?u.href:null;}catch{return null;}
}
