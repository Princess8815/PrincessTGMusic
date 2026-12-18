import {centralCivilMinute} from "./central-world-clock.js?v=central-1";
import {BE_AMAZED_SHOWS} from "./tv-be-amazed.js";
import {PRINCESSTG_MUSIC_VIDEOS} from "./tv-princesstg.js";
import {URIAH_MOVIES} from "./tv-uriah.js";
import {POKEMON_TV_EPISODES} from "./tv-pokemon.js";
import {COMEDY_EPISODES} from "./tv-comedy-lineup.js";
export const TV_CHANNELS=Object.freeze([{number:1,name:"BE AMAZED · Willowfin TV"},{number:2,name:"PrincessTG Music Videos"},{number:3,name:"UriahMovies"},{number:4,name:"Pokémon TV"},...(COMEDY_EPISODES.length?[{number:5,name:"Gills & Grievances"}]:[])]);
export const TV_SETS=Object.freeze({
 bargain_tv:{name:"Willowfin Bargain TV",price:35,w:1,h:1,screenY:.78},
 reef_tv:{name:"Reef Color Television",price:120,w:1,h:1,screenY:.96},
 starlight_tv:{name:"Starlight Widescreen TV",price:245,w:2,h:1,screenY:1.04}
});
export const TV_SHOWS=BE_AMAZED_SHOWS;
const SHOWS_BY_CHANNEL=new Map([[1,TV_SHOWS],[2,PRINCESSTG_MUSIC_VIDEOS],[3,URIAH_MOVIES],[4,POKEMON_TV_EPISODES],[5,COMEDY_EPISODES]]);
export const TV_BREAKS=Object.freeze([
 {title:"Axkea Assembly",text:"Every box includes instructions. We never said they went with your box.",audio:"ad-axkea.mp3",model:"Willowfin Axolotl Statue.glb"},
 {title:"Slime Meadow Fitness",text:"No membership fee. Just run. The slimes are your trainers.",audio:"ad-slime-fitness.mp3"},
 {title:"Old Fin Bait Shop",text:"Old Fin sells irresistible bait. The fish declined to comment.",audio:"ad-old-fin-bait.mp3",model:"Willowfin Pocket Radio.glb"},
 {title:"Willowfin Weather Desk",text:"Tonight's forecast: a 100% chance somebody watered the crops just before it rained.",audio:"ad-willowfin-weather.mp3"},
 {title:"The Axolotl News Desk",text:"A local axolotl was spotted walking away from a pile of coins. Authorities say it was in the tutorial and its inventory was full.",model:"Willowfin Axolotl Statue.glb"},
 {title:"Willowfin Byte Shop",text:"Our computers can run Axolotl RPG. We asked an axolotl to explain. It's still opening another copy."},
 {title:"Starlight Radio",text:"Now playing on a radio near you. Unless you bought the cheap batteries, in which case it was playing on a radio near you.",model:"Willowfin Pocket Radio.glb"}
]);
const DAY=86400,mod=(n,d)=>(n%d+d)%d;
export function tvChannelStep(channel,delta,channels=TV_CHANNELS){
 if(!delta||!channels.length)return channel;
 const i=channels.findIndex(c=>c.number===channel);
 return channels[mod(Math.max(0,i)+Math.sign(delta),channels.length)].number;
}
const scheduleCache=new WeakMap(),MIN_DAY=23*3600,slotLength=show=>show.local?show.seconds:Math.ceil((show.seconds+25)/300)*300;
function episodeOrder(id){
 let hash=2166136261;for(const c of id){hash=Math.imul(hash^c.charCodeAt(0),16777619);}return hash>>>0;
}
export function tvLineupSlates(shows=TV_SHOWS){
 if(scheduleCache.has(shows))return scheduleCache.get(shows);
 const queue=shows.filter(s=>s?.id&&Number.isFinite(s.seconds)&&s.seconds>0&&slotLength(s)<=MIN_DAY)
  .map(s=>({s,key:episodeOrder(s.id)})).sort((a,b)=>a.key-b.key||(a.s.id<b.s.id?-1:a.s.id>b.s.id?1:0)).map(({s})=>s);
 // Give each program a reserved day that fits even on a 23-hour spring day.
 const slates=[];let group=[],used=0;
 for(const show of queue){
  const length=slotLength(show);if(group.length&&used+length>MIN_DAY){slates.push(group);group=[];used=0;}
  group.push(show);used+=length;
 }
 if(group.length)slates.push(group);
 scheduleCache.set(shows,slates);return slates;
}
export function tvGuide(day,shows=TV_SHOWS,daySeconds=DAY){
 const slates=tvLineupSlates(shows);
 if(!slates.length)return [{kind:"break",start:0,end:daySeconds,title:"Willowfin Station Break"}];
 const entries=[],aired=new Set();let start=0;
 const index=mod(day,slates.length);
 function air(show){
  const next=start+slotLength(show);
  if(next>daySeconds)return false;
  const end=start+show.seconds;
  entries.push({kind:"video",...show,start,end});
  if(end<next)entries.push({kind:"break",start:end,end:next,title:"Willowfin Station Break"});
  aired.add(show.id);start=next;return true;
 }
 const slate=slates[index],shift=slates.length===1?mod(day,slate.length):0;
 const todaysSlate=shift?[...slate.slice(shift),...slate.slice(0,shift)]:slate;
 for(const show of todaysSlate)air(show);
 if(slates.length===1){
  // Tiny local/test catalogs can still run a full day after the first cycle.
  for(let i=0;start<daySeconds;i++)if(!air(todaysSlate[i%todaysSlate.length]))break;
 }else{
  // Fill spare space from other days without replaying an episode today.
  for(let shift=1;shift<slates.length&&daySeconds-start>=300;shift++){
   for(const show of slates[(index+shift)%slates.length])if(!aired.has(show.id))air(show);
  }
 }
 if(start<daySeconds)entries.push({kind:"break",start,end:daySeconds,title:"Willowfin Station Break"});
 return entries;
}
const guides=new Map();
const wallTime=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
function midnightFor(day,estimate){
 let guess=Math.floor(estimate/60000)*60000;
 for(let i=0;i<3;i++){const off=centralCivilMinute(guess)-day*1440;if(!off)break;guess-=off*60000;}
 return guess;
}
export function tvDayGuide(now,channel=1){
 const civil=centralCivilMinute(now),day=Math.floor(civil/1440);
 const cacheKey=channel+":"+day;
 if(guides.has(cacheKey))return guides.get(cacheKey);
 const start=midnightFor(day,now-mod(civil,1440)*60000),next=midnightFor(day+1,start+DAY*1000);
 const record={day,dayStart:start,nextMidnight:next,guide:tvGuide(day,SHOWS_BY_CHANNEL.get(channel)??TV_SHOWS,(next-start)/1000)};
 if(guides.size>=TV_CHANNELS.length*2+2)guides.delete(guides.keys().next().value);guides.set(cacheKey,record);return record;
}
export const tvWallTime=millis=>wallTime.format(millis);
export function tvBroadcastAt(now,channel=1){
 const daily=tvDayGuide(now,channel),{day,guide}=daily,seconds=(now-daily.dayStart)/1000;
 const slot=guide.find(s=>seconds>=s.start&&seconds<s.end)??guide[0],elapsed=seconds-slot.start;
 const intermission=slot.kind==="break"?Math.floor(elapsed/22):0;
 return {...daily,key:channel+":"+day+":"+slot.start+":"+intermission,seconds,slot,elapsed,intermission,clip:TV_BREAKS[mod(day+slot.start+intermission,TV_BREAKS.length)]};
}
export function tvGuideTime(seconds){
 const minutes=mod(Math.floor(seconds/60),1440),h=Math.floor(minutes/60);
 return (h%12||12)+":"+String(minutes%60).padStart(2,"0")+(h<12?" AM":" PM");
}
