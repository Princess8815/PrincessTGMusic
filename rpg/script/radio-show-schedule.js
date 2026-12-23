import {staticRadioAd} from "./radio-ad-library.js?v=ad-builder-3";
import {STARLIGHT_EPISODE,STARLIGHT_EPISODE_2,EPISODE_2_AIRINGS} from "./radio-program.js";
// Published show definitions contain only approved audio object names, never access tokens.
// Airing times are wall-clock times in their declared IANA timezone.
const DAY=86400000,HOUR=3600000,MAX=6*HOUR;
const storage="https://firebasestorage.googleapis.com/v0/b/music-and-poetry.firebasestorage.app/o/";
const fmt=new Map();
const text=(value,limit=120)=>typeof value==="string"&&value.trim()&&value.trim().length<=limit&&!/[\p{Cc}\p{Cf}]/u.test(value)?value.trim():"";
const validId=v=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,69}$/.test(v);
const validSong=p=>typeof p==="string"&&/^audio\/[^/\\\p{Cc}]+\.mp3$/iu.test(p)&&!p.includes("..");
const validClip=p=>typeof p==="string"&&/^radio-shows\/[a-z0-9-]{8,64}\.mp3$/.test(p);
const duration=v=>Number.isFinite(v)&&v>=1&&v<=3600?Math.round(v*1000)/1000:0;
export function showAudioUrl(track){return validClip(track?.path)?storage+encodeURIComponent(track.path)+"?alt=media":null;}
function formatter(z){if(!fmt.has(z))fmt.set(z,new Intl.DateTimeFormat("en-US",{timeZone:z,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}));return fmt.get(z);}
function parts(ms,z){return Object.fromEntries(formatter(z).formatToParts(ms).filter(p=>p.type!=="literal").map(p=>[p.type,+p.value]));}
function dayNumber(value){if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN;const ms=Date.parse(value+"T00:00:00Z");return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms:NaN;}
function localDay(ms,z){const p=parts(ms,z);return Date.UTC(p.year,p.month-1,p.day);}
export function wallTime(date,time,zone){
 const day=dayNumber(date),m=/^(\d{2}):(\d{2})$/.exec(time??"");
 if(!Number.isFinite(day)||!m||+m[1]>23||+m[2]>59)return NaN;
 const wall=day+ +m[1]*HOUR+ +m[2]*60000;
 // Test adjacent timezone offsets; earliest instant handles a repeated fall-back hour.
 // A skipped spring-forward hour is not an airing and is surfaced by validation.
 const matches=[];
 for(const sample of [wall-DAY,wall,wall+DAY]){
  let p;try{p=parts(sample,zone);}catch{return NaN;}
  const offset=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-sample;
  const instant=wall-offset,q=parts(instant,zone);
  if(Date.UTC(q.year,q.month-1,q.day,q.hour,q.minute,q.second)===wall)matches.push(instant);
 }
 return matches.length?Math.min(...matches):NaN;
}
const isoDay=ms=>new Date(ms).toISOString().slice(0,10);
function validTrack(t,{clip=false}={}){
 if(!(clip?validClip(t?.path):validSong(t?.path))||!text(t.title)||!duration(t.durationSeconds))return null;
 return {path:t.path,title:text(t.title),durationSeconds:duration(t.durationSeconds)};
}
function normalizedAiring(a){
 const station=validId(a?.station)?a.station:null,zone=text(a?.zone,80)||"America/Chicago",date=a?.date,time=a?.time;
 if(!station||!["once","daily","weekly","monthly"].includes(a?.repeat))return null;
 const start=wallTime(date,time,zone);
 if(!Number.isFinite(start))return null;
 const until=a.until?dayNumber(a.until):Infinity;
 if(Number.isNaN(until)||until<dayNumber(date))return null;
 return {station,zone,date,time,repeat:a.repeat,until:a.until||"",encore:!!a.encore};
}
function readAdSegment(raw){
 const a=staticRadioAd(raw?.path);
 if(a){if(raw.adId!==a.id||!Number.isFinite(raw.durationSeconds)||Math.abs(a.durationSeconds-raw.durationSeconds)>=.001)return null;return {type:"ad",adId:a.id,path:a.path,title:a.title,durationSeconds:a.durationSeconds};}
 if(typeof raw?.adId!=="string"||!/^ad-[a-z0-9-]{8,64}$/.test(raw.adId)||!validClip(raw.path)||!text(raw.title)||!duration(raw.durationSeconds)||raw.durationSeconds>90)return null;
 return {type:"ad",adId:raw.adId,path:raw.path,title:text(raw.title),durationSeconds:duration(raw.durationSeconds)};
}
const known=new WeakMap();
export function readShow(raw){if(!raw||typeof raw!=="object")return null;if(known.has(raw))return known.get(raw);
 if(!validId(raw?.id)||!text(raw?.title)||!Array.isArray(raw.segments)||!Array.isArray(raw.airings)||!raw.segments.length||raw.segments.length>40||!raw.airings.length||raw.airings.length>24)return null;
 const segments=raw.segments.map(s=>s?.type==="music"?{type:"music"}:s?.type==="ad"?readAdSegment(s):["audio","song"].includes(s?.type)?(()=>{const t=validTrack(s,{clip:s.type==="audio"});return t?{type:s.type,...t}:null;})():null);
 const airings=raw.airings.map(normalizedAiring);
 if(segments.some(s=>!s)||airings.some(a=>!a))return null;
 const pools={};
 for(const a of airings){
  const pool=Array.isArray(raw.pools?.[a.station])?raw.pools[a.station]:[];
  const seen=new Set();pools[a.station]=pool.slice(0,2000).map(t=>validTrack(t)).filter(t=>t&&!seen.has(t.path)&&seen.add(t.path)).sort((a,b)=>a.path.localeCompare(b.path,"en"));
  if(segments.some(s=>s.type==="music")&&!pools[a.station].length)return null;
 }
 const effectiveFrom=Number.isFinite(raw.effectiveFrom)&&raw.effectiveFrom>=0?Math.floor(raw.effectiveFrom):0;
 const show={id:raw.id,title:text(raw.title),segments,airings,pools,effectiveFrom};
 if(airings.some(a=>maxShowMs(show,a.station)>MAX))return null;
 known.set(raw,show);return show;
}
export function maxShowMs(show,station){
 const longest=Math.max(0,...(show.pools?.[station]??[]).map(t=>t.durationSeconds));
 return Math.round(1000*show.segments.reduce((n,s)=>n+(s.type==="music"?longest:s.durationSeconds),0));
}
function dates(a,from,to){
 const start=dayNumber(a.date),last=a.until?dayNumber(a.until):Infinity,out=[];
 for(let d=Math.max(start,localDay(from,a.zone)-DAY);d<=Math.min(last,localDay(to,a.zone)+DAY);d+=DAY){
  const diff=(d-start)/DAY;
  if(a.repeat==="once"&&diff!==0||a.repeat==="weekly"&&diff%7!==0||a.repeat==="monthly"&&new Date(d).getUTCDate()!==new Date(start).getUTCDate())continue;
  const ms=wallTime(isoDay(d),a.time,a.zone);
  if(ms>=from&&ms<=to)out.push(ms);
 }
 return out;
}
export function stationOccurrences(shows,station,from,to){
 const out=[];
 for(const raw of (Array.isArray(shows)?shows:[]).slice(0,48)){
  const show=readShow(raw);if(!show)continue;
  for(const [index,a] of show.airings.entries())if(a.station===station){
   for(const start of dates(a,Math.max(from,show.effectiveFrom),to))out.push({show,airing:a,index,start});
  }
 }
 return out.sort((a,b)=>a.start-b.start||a.show.id.localeCompare(b.show.id)||a.index-b.index);
}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function neighboringSongs(baseSlot,start,maxEnd){
 const recent=new Map(),add=(slot,count)=>{const t=slot?.track;if(t?.path&&!t.ad&&!t.program&&!t.announcement&&!t.stationId)recent.set(t.path,(recent.get(t.path)??0)+count);};
 if(typeof baseSlot!=="function")return recent;
 let t=start-1,n=0;for(let i=0;i<60&&n<8;i++){const s=baseSlot(t);if(!s||s.start>=t+1)break;const before=recent.size;add(s,9-n);if(recent.size>before)n++;t=s.start-1;}
 // Exclude songs likely to resume immediately after or during the show. No overlap; base schedule advances even while interrupted.
 t=start;n=0;for(let i=0;i<160&&t<=maxEnd+45*60000;i++){const s=baseSlot(t);if(!s||s.end<=t)break;add(s,t<maxEnd?1:Math.max(1,8-n++));t=s.end;if(t>=maxEnd&&n>=8)break;}
 return recent;
}
export function showTimeline(occurrence,baseSlot){
 const {show,airing,start}=occurrence,station=airing.station,pool=show.pools[station]??[];
 const recent=neighboringSongs(baseSlot,start,start+maxShowMs(show,station)),chosen=new Set(),explicit=new Set(show.segments.filter(s=>s.type==="song").map(s=>s.path));
 let cursor=start;
 return show.segments.map((segment,index)=>{
  let song=segment;
  if(segment.type==="music"){
   const scored=pool.map(t=>({t,penalty:(chosen.has(t.path)?10000:0)+(explicit.has(t.path)?1000:0)+(recent.get(t.path)??0)*10,seed:hash(show.id+":"+station+":"+start+":"+index+":"+t.path)}));
   scored.sort((a,b)=>a.penalty-b.penalty||a.seed-b.seed||a.t.path.localeCompare(b.t.path));
   song=scored[0]?.t;if(!song)return null;
  }
  chosen.add(song.path);
  const from=cursor;cursor+=Math.round(song.durationSeconds*1000);
  return {start:from,end:cursor,key:station+":show:"+show.id+":"+start+":"+index,
   track:{...song,artist:"PrincessTG",program:segment.type==="audio",show:true,showTitle:show.title,kind:segment.type==="ad"?"break":segment.type==="audio"?"show-audio":"show-song",...(segment.type==="ad"?{ad:true,uploadedAd:validClip(song.path)}:segment.type==="audio"?{audioUrl:showAudioUrl(song)}:{})}};
 }).filter(Boolean);
}
const schedulerCache=new WeakMap();
export function radioShowSlot(station,now,shows,baseSlot){
 if(!station?.id||!Number.isFinite(now)||!Array.isArray(shows)||!shows.length)return {slot:null,next:Infinity};
 let cache=schedulerCache.get(shows);if(!cache){cache=new Map();schedulerCache.set(shows,cache);}const previous=cache.get(station.id);
 if(previous&&now>=previous.from&&now<previous.until){const row=previous.timeline?.find(r=>now>=r.start&&now<r.end);return row?{slot:{...row,offsetSeconds:(now-row.start)/1000},next:row.end,possibleStart:previous.possibleStart}:{slot:null,next:previous.next,possibleStart:previous.possibleStart,lastEnd:previous.lastEnd};}
 const candidates=stationOccurrences(shows,station.id,now-MAX,now+MAX).filter(o=>o.start<=now+MAX);
 let occupiedUntil=-Infinity,next=Infinity,possibleStart=0,lastEnd=-Infinity;
 for(const o of candidates){
  if(o.start<occupiedUntil)continue; // deterministic earliest-start wins if conflicting data arrives
  if(o.start>now){next=Math.min(next,o.start);break;}
  const timeline=showTimeline(o,baseSlot);occupiedUntil=timeline.at(-1)?.end??o.start;
  if(now<o.start+maxShowMs(o.show,station.id))possibleStart=o.start;if(occupiedUntil<=now)lastEnd=Math.max(lastEnd,occupiedUntil);
  const row=timeline.find(r=>now>=r.start&&now<r.end);
  if(row){cache.set(station.id,{from:now,until:occupiedUntil,timeline,possibleStart:o.start});return {slot:{...row,offsetSeconds:(now-row.start)/1000},next:row.end,possibleStart:o.start};}
 }
 cache.set(station.id,{from:now,until:Math.min(next,now+60000),next,possibleStart,lastEnd});return {slot:null,next,possibleStart,lastEnd};
}
export function validateShowSchedule(shows,now=Date.now()){
 const normalized=shows.map(readShow);if(normalized.some(s=>!s))throw Error("Each published show needs valid segments, dates, stations and a total duration under six hours.");
 if(new Set(normalized.map(s=>s.id)).size!==normalized.length||normalized.length>48)throw Error("Duplicate show, or more than 48 published shows.");
 const ids=new Set(normalized.flatMap(s=>s.airings.map(a=>a.station)));
 // Examine 400 days and every explicit future anchor, so scheduled one-offs outside the normal horizon are checked.
 const times=[now,...normalized.flatMap(s=>s.airings.map(a=>wallTime(a.date,a.time,a.zone)))];
 for(const station of ids)for(const time of times){
  const occ=stationOccurrences(normalized,station,time-MAX,time+400*DAY);
  let prior=null;
  for(const o of occ){
   if(station==="holiday")throw Error("The holiday album broadcast is reserved; pick a different show station.");
   if(station==="starlight-radio"){const end=o.start+maxShowMs(o.show,station), day=localDay(o.start,"America/Chicago");
    const protectedStarts=[wallTime(isoDay(day-DAY),"19:00","America/Chicago"),wallTime(isoDay(day),"19:00","America/Chicago"),wallTime(isoDay(day+DAY),"19:00","America/Chicago")];
    if(protectedStarts.some(at=>o.start<at+STARLIGHT_EPISODE.durationSeconds*1000&&end>at)||EPISODE_2_AIRINGS.some(at=>o.start<at+STARLIGHT_EPISODE_2.durationSeconds*1000&&end>at))throw Error("Airing conflicts with the existing Starlight Show broadcast. Choose another time.");
   }
   if(prior&&o.start<prior.end)throw Error("Airing conflict on "+station+": "+prior.title+" / "+o.show.title+" ("+new Date(o.start).toISOString()+").");
   prior={title:o.show.title,end:o.start+maxShowMs(o.show,station)};
  }
 }
 return normalized;
}


// Do not begin a commercial or station announcement that cannot fit before
// the next show; use an explicit silent transition instead of a chopped ad.
export function beforeShowSlot(old,next,lastEnd=-Infinity){
 if(!old)return null;
 if(old.start<lastEnd&&lastEnd<old.end&&(old.track?.ad||old.track?.announcement||old.track?.stationId))return {key:old.key+":resume-transition",start:lastEnd,end:Math.min(old.end,next),offsetSeconds:Math.max(0,(old.start+old.offsetSeconds*1000-lastEnd)/1000),track:{path:"radio-show-transition",silent:true,title:"Station returning to normal broadcast",durationSeconds:(old.end-lastEnd)/1000}};
 if(!Number.isFinite(next)||old.end<=next)return old;
 if(old.track?.ad||old.track?.announcement||old.track?.stationId)return {key:old.key+":show-transition",start:old.start,end:next,offsetSeconds:old.offsetSeconds,track:{path:"radio-show-transition",silent:true,title:"Stand by for the next show",durationSeconds:(next-old.start)/1000}};
 return {...old,end:next};
}
