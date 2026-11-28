export const START_MINUTE=360;
const DAY=1440,MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"],DAYS=[31,28,31,30,31,30,31,31,30,31,30,31];
export function validGameTime(n){return Number.isSafeInteger(n)&&n>=360&&n<=1000000000;}
export function createClock(){return {minutes:360,fraction:0};}
export function formatTime(n){const h=Math.floor(n/60)%24;return (h%12||12)+":"+String(n%60).padStart(2,"0")+(h<12?" AM":" PM");}
export function calendarAt(n){
 const day=Math.floor(n/DAY),index=(78+day)%365;let d=index,m=0;while(d>=DAYS[m])d-=DAYS[m++];
 return {date:d+1,month:MONTHS[m],year:1+Math.floor(day/365),season:index>=78&&index<171?"Spring":index>=171&&index<264?"Summer":index>=264&&index<354?"Autumn":"Winter",time:formatTime(n%DAY)};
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
export function bedNear(scene,p){const t=scene.tileSize;return scene.id==="house"&&(scene.furniture??[]).some(b=>b.type==="bed"&&Math.hypot(p.x-Math.max(b.x*t,Math.min(p.x,(b.x+b.width)*t)),p.y-Math.max(b.y*t,Math.min(p.y,(b.y+b.height)*t)))<=t*.65);}
export class CalendarHUD{
 constructor(){this.date=document.getElementById("rpg-game-date");this.time=document.getElementById("rpg-game-time");}
 render(clock){const c=calendarAt(clock.minutes),date=c.season+" · "+c.month+" "+c.date+" · Year "+c.year;if(this.date.textContent!==date)this.date.textContent=date;if(this.time.textContent!==c.time)this.time.textContent=c.time;}
}
