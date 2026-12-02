import {HOLIDAYS,WEEKDAYS,holidaysAt,validCustomDate} from "./holidays.js";
import {gameDate,formatTime} from "./calendar.js";
export const BUILDINGS=[{id:"house",name:"Your House"},{id:"shop",name:"General Store"},{id:"blacksmith",name:"Blacksmith"},{id:"forge",name:"Smeltery"},{id:"bank",name:"Bank"},{id:"sawmill",name:"Sawmill"}];
export function defaultHours(){return Object.fromEntries(BUILDINGS.map(b=>[b.id,{mode:b.id==="shop"?"scheduled":"always",opens:480,closes:1020,closedDays:[],closedHolidays:[],observed:false,customDates:[]}]));}
const holidayIds=new Set(HOLIDAYS.map(h=>h.id));
const unique=(a,fn,max)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&a.every(fn);
export function validHours(s){return ["always","scheduled","locked"].includes(s?.mode)&&Number.isInteger(s.opens)&&s.opens>=0&&s.opens<1440&&Number.isInteger(s.closes)&&s.closes>=0&&s.closes<1440&&(s.mode!=="scheduled"||s.opens!==s.closes)&&unique(s.closedDays??[],n=>Number.isInteger(n)&&n>=0&&n<=6,7)&&unique(s.closedHolidays??[],id=>holidayIds.has(id),HOLIDAYS.length)&&typeof(s.observed??false)==="boolean"&&unique(s.customDates??[],validCustomDate,40);}
export function mergeHours(overrides={}){const defaults=defaultHours();for(const id of Object.keys(defaults))if(validHours(overrides[id])){const {mode,opens,closes,closedDays=[],closedHolidays=[],observed=false,customDates=[]}=overrides[id];defaults[id]={mode,opens,closes,closedDays,closedHolidays,observed,customDates};}return defaults;}
export function closureReason(hours,id,minutes){
 if(id==="outside")return "";
 const s=hours[id];if(!s)return "";if(s.mode==="locked")return "locked";
 const date=gameDate(minutes);
 if((s.closedDays??[]).includes(date.getUTCDay()))return "closed on "+WEEKDAYS[date.getUTCDay()]+"s";
 const h=holidaysAt(date,s.observed).find(h=>(s.closedHolidays??[]).includes(h.id));
 if(h)return "closed for "+h.name;
 if((s.customDates??[]).includes(date.toISOString().slice(5,10)))return "closed for a special holiday";
 if(s.mode==="always")return "";
 const now=minutes%1440,open=s.opens<s.closes?now>=s.opens&&now<s.closes:now>=s.opens||now<s.closes;
 return open?"":"closed. Hours: "+formatTime(s.opens)+"–"+formatTime(s.closes);
}
export function buildingOpen(hours,id,minutes){return !closureReason(hours,id,minutes);}
export function closedMessage(hours,id,minutes){const name=BUILDINGS.find(b=>b.id===id)?.name??"Building";return name+" is "+(closureReason(hours,id,minutes)||"closed")+".";}
export async function watchBuildingHours(callback){
 const [{db},{collection,onSnapshot}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);
 return onSnapshot(collection(db,"rpgBuildingHours"),{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache)callback(mergeHours(Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]))));},e=>console.warn("Building hours unavailable; retaining last known settings",e));
}
