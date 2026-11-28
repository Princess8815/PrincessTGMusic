import {formatTime} from "./calendar.js";
export const BUILDINGS=[{id:"house",name:"Your House"},{id:"shop",name:"General Store"},{id:"blacksmith",name:"Blacksmith"},{id:"forge",name:"Smeltery"},{id:"bank",name:"Bank"}];
export function defaultHours(){return Object.fromEntries(BUILDINGS.map(b=>[b.id,{mode:b.id==="shop"?"scheduled":"always",opens:480,closes:1020}]));}
export function validHours(s){return ["always","scheduled","locked"].includes(s?.mode)&&Number.isInteger(s.opens)&&s.opens>=0&&s.opens<1440&&Number.isInteger(s.closes)&&s.closes>=0&&s.closes<1440&&(s.mode!=="scheduled"||s.opens!==s.closes);}
export function mergeHours(overrides={}){const defaults=defaultHours();for(const id of Object.keys(defaults))if(validHours(overrides[id])){const {mode,opens,closes}=overrides[id];defaults[id]={mode,opens,closes};}return defaults;}
export function buildingOpen(hours,id,minutes){
 if(id==="outside")return true;
 const s=hours[id];if(!s||s.mode==="always")return true;if(s.mode==="locked")return false;
 const now=minutes%1440;return s.opens<s.closes?now>=s.opens&&now<s.closes:now>=s.opens||now<s.closes;
}
export function closedMessage(hours,id){const s=hours[id],name=BUILDINGS.find(b=>b.id===id)?.name??"Building";return s?.mode==="locked"?name+" is locked.":name+" is closed. Opens at "+formatTime(s?.opens??480)+"; closes at "+formatTime(s?.closes??1020)+".";}
export async function watchBuildingHours(callback){
 const [{db},{collection,onSnapshot}]=await Promise.all([import("../../script/firebase.js"),import("https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js")]);
 return onSnapshot(collection(db,"rpgBuildingHours"),{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache)callback(mergeHours(Object.fromEntries(snap.docs.map(d=>[d.id,d.data()]))));},e=>console.warn("Building hours unavailable; retaining last known settings",e));
}
