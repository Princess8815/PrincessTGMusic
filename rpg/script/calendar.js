import {WEEKDAYS,holidaysAt} from "./holidays.js";
export const START_MINUTE=360;
export const START_DATE=Date.UTC(2001,2,20);
export function gameDate(n){return new Date(START_DATE+Math.floor(n/1440)*86400000);}
const DAY=1440,MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
export function validGameTime(n){return Number.isSafeInteger(n)&&n>=360&&n<=1000000000;}
export function createClock(){return {minutes:360,fraction:0};}
export function formatTime(n){const h=Math.floor(n/60)%24;return (h%12||12)+":"+String(n%60).padStart(2,"0")+(h<12?" AM":" PM");}
export function calendarAt(n){
 const d=gameDate(n),month=d.getUTCMonth()+1,date=d.getUTCDate(),md=month*100+date;
 return {date,month:MONTHS[month-1],year:d.getUTCFullYear(),weekday:WEEKDAYS[d.getUTCDay()],season:md>=320&&md<621?"Spring":md>=621&&md<922?"Summer":md>=922&&md<1221?"Autumn":"Winter",time:formatTime(n%DAY),holidays:holidaysAt(d).map(h=>h.name)};
}
export function advanceActivityClock(clock,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return;
 const carry=clock.fraction+seconds,whole=Math.floor(carry+1e-9);
 clock.minutes=Math.min(1000000000,clock.minutes+whole);clock.fraction=Math.max(0,carry-whole);
}
export function nextMorning(n){return (Math.floor(n/DAY)+(n%DAY>=360?1:0))*DAY+360;}
export function advanceClock(clock,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return false;
 clock.fraction+=seconds;const whole=Math.floor(clock.fraction+1e-9);if(!whole)return false;clock.fraction=Math.max(0,clock.fraction-whole);
 const cutoff=(Math.floor(clock.minutes/DAY)+(clock.minutes%DAY>=120?1:0))*DAY+120;
 if(clock.minutes+whole>=cutoff){clock.minutes=cutoff;clock.fraction=0;return true;}
 clock.minutes+=whole;return false;
}
export function recoverStamina(stats,reason){const max=stats.maxStamina,bonus=Math.floor(max*.7+1e-9);stats.stamina=reason==="sleep"?max:reason==="exhaustion"?bonus:Math.min(max,Math.max(0,stats.stamina)+bonus);return stats.stamina;}
export function wakeClock(clock){clock.minutes=nextMorning(clock.minutes);clock.fraction=0;}
export function bedNear(scene,p){const t=scene.tileSize;return (scene.id==="house"||scene.id.startsWith("estate-"))&&[...(scene.furniture??[]).filter(b=>b.type==="bed"),...(scene.estateObjects??[]).filter(o=>o.furniture?.kind==="f49").map(o=>({...o,width:o.w,height:o.h}))].some(b=>Math.hypot(p.x-Math.max(b.x*t,Math.min(p.x,(b.x+b.width)*t)),p.y-Math.max(b.y*t,Math.min(p.y,(b.y+b.height)*t)))<=t*.78);}
export class CalendarHUD{
 constructor(){this.date=document.getElementById("rpg-game-date");this.time=document.getElementById("rpg-game-time");}
 render(minutes){const c=calendarAt(minutes),date=c.season+" · "+c.weekday+", "+c.month+" "+c.date+", "+c.year+(c.holidays.length?" · "+c.holidays.join(", "):"");if(this.date.textContent!==date)this.date.textContent=date;if(this.time.textContent!==c.time+" CT")this.time.textContent=c.time+" CT";}
}
