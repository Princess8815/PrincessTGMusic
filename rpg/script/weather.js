import {calendarAt,formatTime} from "./calendar.js";
import {worldMinute} from "./central-world-clock.js?v=central-1";
import {playerRegion} from "./geography.js";
export const WEATHER=["Clear","Cloudy","Rain","Fog","Storm","Snow"];
// Temperature baselines in Celsius by season, and chance of a wet weather front.
const profiles={Moderate:{temps:[12,24,13,-2],wet:.23},Tropical:{temps:[27,30,28,26],wet:.53},Arid:{temps:[23,37,25,14],wet:.07},Mediterranean:{temps:[18,29,19,10],wet:.18},Cold:{temps:[3,15,4,-15],wet:.29},Polar:{temps:[-12,2,-9,-28],wet:.24}};
const seasons=["Spring","Summer","Autumn","Winter"];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed,n){let h=2166136261;for(const ch of String(seed)+":"+n){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296;}
export function regionalWeather(region,minutes){
 const id=region.id??"willowfin",profile=profiles[region.climate]??profiles.Moderate,day=Math.floor(minutes/1440),block=Math.floor(minutes/360),hour=(minutes%1440)/60;
 const season=calendarAt(minutes).season,seasonIndex=seasons.indexOf(season),base=profile.temps[seasonIndex]??12;
 // A wet front lasts one or two six-hour blocks, not the entire day.
 const local=rng(id+":period",block),seasonFactor=[1.12,.82,1.05,.9][seasonIndex]??1;
 const rainyDay=rng(id+":front-v2",day)<profile.wet*seasonFactor;
 const duration=rng(id+":front-duration",day)<.30?2:1,start=Math.floor(rng(id+":front-start",day)*(5-duration));
 const wet=rainyDay&&block%4>=start&&block%4<start+duration;
 const centerHour=(block%4)*6+3,variation=(rng(id+":temp",day)-.5)*9+(wet?-2:1),temp=Math.round(base+Math.sin((hour-9)*Math.PI/12)*5+variation),blockTemp=base+Math.sin((centerHour-9)*Math.PI/12)*5+variation,cloud=wet||local>.65;
 let condition=wet?(blockTemp<=0?"Snow":local>.78?"Storm":"Rain"):centerHour<9&&local>.8&&blockTemp>0?"Fog":cloud?"Cloudy":"Clear";
 if(condition==="Storm"&&region.climate==="Polar")condition="Snow";
 const wind=Math.round((condition==="Storm"?32:condition==="Rain"||condition==="Snow"?12:5)+rng(id+":wind",block)*(condition==="Storm"?30:15));
 const rainChance=condition==="Rain"||condition==="Storm"||condition==="Snow"?Math.round(75+local*24):condition==="Cloudy"?Math.round(15+local*20):Math.round(local*12);
 const humidity=Math.round(clamp((wet?78:region.climate==="Arid"?25:50)+local*18,10,99));
 return {condition,temp,wind,windDirection:["N","NE","E","SE","S","SW","W","NW"][Math.floor(rng(id+":direction",block)*8)],humidity,rainChance,region,minutes};
}
export const watersCrops=condition=>condition==="Rain"||condition==="Storm";
// Forecast and actual weather share exactly the same six-hour conditions.
export function rainBetween(region,from,to){
 if(!region||!Number.isFinite(from)||!Number.isFinite(to)||to<from)return false;
 for(let block=Math.floor(from/360);block<=Math.floor(to/360);block++)if(watersCrops(regionalWeather(region,block*360+180).condition))return true;
 return false;
}
const weatherCache=new WeakMap();
export function weatherForPlayer(world,p,minutes){const region=playerRegion(world,p),key=region.id+":"+minutes,old=weatherCache.get(world);if(old?.key===key)return old.value;const value=regionalWeather(region,minutes);weatherCache.set(world,{key,value});return value;}
export function forecast(region,minutes,days=3){const start=Math.floor(minutes/360)*360;return Array.from({length:days*4},(_,i)=>regionalWeather(region,start+i*360+180));}
export const FISH_WEATHER_DIFFICULTY={Clear:0,Cloudy:0,Rain:-1,Fog:1,Storm:2,Snow:1};
export const WEATHER_ICONS={Clear:"☀",Cloudy:"☁",Rain:"☂",Fog:"≋",Storm:"ϟ",Snow:"❄"};
export class WeatherHUD{
 constructor(game){this.game=game;this.dialog=document.getElementById("weather-dialog");this.label=document.getElementById("rpg-weather");this.region=document.getElementById("rpg-climate-region");this.select=document.getElementById("weather-region");this.body=document.getElementById("weather-forecast");this.now=document.getElementById("weather-now");this.select.onchange=()=>this.draw();document.getElementById("weather-open").onclick=()=>{if(!game.active||!game.world||document.querySelector("dialog[open]"))return;game.clearKeys();this.select.replaceChildren(...Object.entries(game.world.geography.regions).map(([id,r])=>{const o=document.createElement("option");o.value=id;o.textContent=r.name+" ("+r.climate+")";return o;}));this.select.value=playerRegion(game.world,game.player).id;this.draw();this.dialog.showModal();};document.getElementById("weather-close").onclick=()=>this.close();this.dialog.addEventListener("close",()=>{game.clearKeys();if(game.active)game.canvas.focus();});}
 close(){if(this.dialog.open)this.dialog.close();}
 update(w,indoors){const text=(indoors?"Outside: ":"")+WEATHER_ICONS[w.condition]+" "+w.condition+" · "+w.temp+"°C";if(this.label.textContent!==text)this.label.textContent=text;const name=w.region.name+" · "+w.region.climate;if(this.region.textContent!==name)this.region.textContent=name;}
 draw(){const g=this.game,id=this.select.value,r={id,...g.world.geography.regions[id]},m=worldMinute(g),w=regionalWeather(r,m);this.now.textContent=w.condition+" · "+w.temp+"°C · Wind "+w.windDirection+" "+w.wind+" km/h · Humidity "+w.humidity+"%";this.body.replaceChildren();for(const entry of forecast(r,m)){const c=calendarAt(entry.minutes),row=document.createElement("div");row.className="forecast-row";for(const s of [c.weekday+" "+c.month+" "+c.date,formatTime(Math.floor(entry.minutes/360)*360%1440),WEATHER_ICONS[entry.condition]+" "+entry.condition,entry.temp+"°C",entry.rainChance+"%",entry.windDirection+" "+entry.wind+" km/h"]){const span=document.createElement("span");span.textContent=s;row.append(span);}this.body.append(row);}}
}
