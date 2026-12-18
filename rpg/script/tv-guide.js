import {centralCivilMinute} from "./central-world-clock.js?v=central-1";
export const TV_CHANNELS=Object.freeze([{number:1,name:"BE AMAZED · Willowfin TV"}]);
export const TV_SETS=Object.freeze({
 bargain_tv:{name:"Willowfin Bargain TV",price:35,w:1,h:1,screenY:.78},
 reef_tv:{name:"Reef Color Television",price:120,w:1,h:1,screenY:.96},
 starlight_tv:{name:"Starlight Widescreen TV",price:245,w:2,h:1,screenY:1.04}
});
// Verified public, embeddable uploads from the official BE AMAZED channel.
export const TV_SHOWS=Object.freeze([
 {id:"MeOEasVGKqI",title:"When The Luckiest People Win The Food Lottery",seconds:2027},
 {id:"L7JAAKywYQY",title:"Mind Bending Comparisons You Won't Get Your Head Around",seconds:2223},
 {id:"gdpCvNzkXos",title:"When You Finally SEE What's Hidden in Famous Logos",seconds:3396},
 {id:"AMQNL5qnwNc",title:"this is the end :(",seconds:564}
]);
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
export function tvGuide(day,shows=TV_SHOWS,daySeconds=DAY){
 if(!shows.length)return [{kind:"break",start:0,end:daySeconds,title:"Willowfin Station Break"}];
 const entries=[];let start=0,i=0;
 while(start<daySeconds){
  const show=shows[mod(day+i,shows.length)],end=start+show.seconds,next=start+Math.ceil((show.seconds+25)/300)*300;
  if(next>daySeconds){entries.push({kind:"break",start,end:daySeconds,title:"Willowfin Station Break"});break;}
  entries.push({kind:"video",...show,start,end},{kind:"break",start:end,end:next,title:"Willowfin Station Break"});start=next;i++;
 }
 return entries;
}
const guides=new Map();
const wallTime=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
function midnightFor(day,estimate){
 let guess=Math.floor(estimate/60000)*60000;
 for(let i=0;i<3;i++){const off=centralCivilMinute(guess)-day*1440;if(!off)break;guess-=off*60000;}
 return guess;
}
export function tvDayGuide(now){
 const civil=centralCivilMinute(now),day=Math.floor(civil/1440);
 if(guides.has(day))return guides.get(day);
 const start=midnightFor(day,now-mod(civil,1440)*60000),next=midnightFor(day+1,start+DAY*1000);
 const record={day,dayStart:start,nextMidnight:next,guide:tvGuide(day,TV_SHOWS,(next-start)/1000)};
 if(guides.size>=3)guides.delete(guides.keys().next().value);guides.set(day,record);return record;
}
export const tvWallTime=millis=>wallTime.format(millis);
export function tvBroadcastAt(now){
 const daily=tvDayGuide(now),{day,guide}=daily,seconds=(now-daily.dayStart)/1000;
 const slot=guide.find(s=>seconds>=s.start&&seconds<s.end)??guide[0],elapsed=seconds-slot.start;
 const intermission=slot.kind==="break"?Math.floor(elapsed/22):0;
 return {...daily,key:day+":"+slot.start+":"+intermission,seconds,slot,elapsed,intermission,clip:TV_BREAKS[mod(day+slot.start+intermission,TV_BREAKS.length)]};
}
export function tvGuideTime(seconds){
 const minutes=mod(Math.floor(seconds/60),1440),h=Math.floor(minutes/60);
 return (h%12||12)+":"+String(minutes%60).padStart(2,"0")+(h<12?" AM":" PM");
}
