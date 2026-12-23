import {brandStation} from "./radio-branding.js";
// Shared broadcast schedule, independent of game time or a player's listening history.
export const STARLIGHT_STATION="starlight-radio";
export const STARLIGHT_EPISODE=Object.freeze({"path":"starlight-show-ep-1","title":"The Starlight Show · Episode 1","program":true,"durationSeconds":3634.896,"url":"https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/rpg-radio%2Fstarlight-show-ep-1.mp3?alt=media&token=eda9cd3a-ea9c-4bfa-9655-c62a75c1cc91"});
export const STARLIGHT_EPISODE_2=Object.freeze({path:"starlight-show-ep-2",title:"The Starlight Show: Episode 2",program:true,durationSeconds:3460.915873,url:"https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/rpg-radio%2Fstarlight-show-ep-2.mp3?alt=media&token=2453f6b5-d559-4998-831e-e35b42678ae2&v=master"});
// The event is a single day in Central time; every listener shares these UTC instants.
export const EPISODE_2_AIRINGS=Object.freeze([6,12,18,24].map(hour=>Date.UTC(2027,0,1,hour)));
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
export function starlightEpisode2Airing(now,program=STARLIGHT_EPISODE_2){
 if(!Number.isFinite(now)||!(program?.durationSeconds>0))return null;
 const duration=program.durationSeconds*1000;
 const start=EPISODE_2_AIRINGS.find(at=>now>=at&&now<at+duration);
 return start===undefined?null:{start,end:start+duration,live:true,offsetSeconds:(now-start)/1000,program};
}
export function currentStarlightAiring(now,program=STARLIGHT_EPISODE){
 const special=program?.path===STARLIGHT_EPISODE.path&&starlightEpisode2Airing(now);
 if(special)return special;
 const daily=starlightAiring(now,program);return daily&&{...daily,program};
}
export function episode2PromoActive(now){return Number.isFinite(now)&&now<EPISODE_2_AIRINGS.at(-1);}
const scheduleCache=new Map();
export function episode2LocalAirings(timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone){
 if(scheduleCache.has(timeZone))return scheduleCache.get(timeZone);
 let date,time;
 try{date=new Intl.DateTimeFormat("en-US",{weekday:"short",month:"short",day:"numeric",timeZone});time=new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",timeZone,timeZoneName:"short"});}
 catch{if(timeZone!=="America/Chicago")return episode2LocalAirings("America/Chicago");throw Error("Central time unavailable");}
 const rows=Object.freeze(EPISODE_2_AIRINGS.map(airing=>Object.freeze({date:date.format(airing),time:time.format(airing)})));
 scheduleCache.set(timeZone,rows);return rows;
}
export function episode2LocalSchedule(timeZone){
 const days=new Map();
 for(const {date,time} of episode2LocalAirings(timeZone)){if(!days.has(date))days.set(date,[]);days.get(date).push(time);}
 return [...days].map(([day,times])=>day+": "+times.join(", ")).join(" / ");
}
export function businessRadioStation(stations,id,now,preferred){
 if(!Array.isArray(stations)||!id||!Number.isFinite(now))return null;
 const show=stations.find(s=>s.id===STARLIGHT_STATION);
 if(show?.program&&currentStarlightAiring(now,show.program)?.live)return show;
 const available=s=>s.id!==STARLIGHT_STATION&&(s.tracks?.length||s.yearAlbum?.length);
 const selected=preferred&&stations.find(s=>s.id===preferred&&available(s));
 if(selected)return selected;
 const choices=stations.filter(available).sort((a,b)=>a.id.localeCompare(b.id,"en"));
 let hash=2166136261;for(const c of id){hash^=c.codePointAt(0);hash=Math.imul(hash,16777619);}
 return choices.length?choices[(hash>>>0)%choices.length]:null;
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
export function addStarlightRadio(stations,program=STARLIGHT_EPISODE,profiles={}){
 if(!starlightProgramUrl(program)||!program.title||!Number.isFinite(program.durationSeconds)||program.durationSeconds<=0)return stations;
 const songs=stations.find(s=>s.id==="mix")?.tracks;
 if(!songs?.length)return stations;
 return [...stations,brandStation({id:STARLIGHT_STATION,label:"Starlight Radio (Music & Shows)",tracks:songs,program},profiles)];
}
export function starlightProgramUrl(track){
 if(track?.program!==true||!track.url)return null;
 try{const u=new URL(track.url);return u.origin===audioHost&&u.pathname.startsWith("/v0/b/music-and-poetry.firebasestorage.app/o/")&&u.searchParams.get("alt")==="media"?u.href:null;}catch{return null;}
}
