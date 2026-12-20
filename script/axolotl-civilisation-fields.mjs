import {classicBuildGate} from "./axolotl-civilisation-build-requirements.mjs";
import {FIELD_BUILDINGS,fieldsUsed,fieldsAllowed,productionPercent,setProduction} from "./axolotl-civilisation-town-hall.mjs";
import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs";
import {ACADEMY_VERSION} from "./axolotl-civilisation-city-plots.mjs";
export const FIELDS_VERSION=14;
export {FIELD_BUILDINGS};
export const FIELD_INFO=Object.freeze({
  farm:{label:"Farm",resource:"food",icon:"🌾",base:2},
  woodcutter:{label:"Sawmill",resource:"wood",icon:"🪵",base:1},
  quarry:{label:"Quarry",resource:"stone",icon:"🪨",base:.5},
  ironMine:{label:"Iron Mine",resource:"iron",icon:"⛏",base:.5},
});
export const isField=id=>Object.hasOwn(FIELD_INFO,id);
export const fieldLevel=(state,id,index)=>isField(id)&&Number.isSafeInteger(index)&&index>=0&&index<(state.buildings?.[id]??0)
  ? state.fieldLevels?.[id]?.[index]??1 : 0;
export function restoreFieldLevels(raw,buildings){
  return Object.fromEntries(FIELD_BUILDINGS.map(id=>[id,Object.fromEntries(Object.entries(raw?.[id]??{}).flatMap(([key,n])=>{
    const i=Number(key);
    return Number.isSafeInteger(i)&&String(i)===key&&i>=0&&i<buildings[id]&&Number.isSafeInteger(n)&&n>=2?[[key,n]]:[];
  }))]));
}
// Classic Age I fields grow 1, 3, 6, 10... in labor and hourly production.
// Here one population unit represents a crew, and yields are budgeted per second.
export const fieldCrew=level=>Math.min(Number.MAX_SAFE_INTEGER,level*(level+1)/2);
const fieldExtras=new WeakMap();
export function fieldCapacity(state,id){
  const levels=state.fieldLevels?.[id];
  if (!levels)return state.buildings[id]??0;
  if(!fieldExtras.has(levels))fieldExtras.set(levels,Object.values(levels).reduce((sum,n)=>sum+fieldCrew(n)-1,0));
  return Math.min(Number.MAX_SAFE_INTEGER,(state.buildings[id]??0)+fieldExtras.get(levels));
}
export const fieldTarget=(state,id)=>fieldCapacity(state,id)*productionPercent(state,FIELD_INFO[id].resource)/100;
export const surveyedField=state=>fieldsUsed(state.buildings)<fieldsAllowed(state);
export function plotQuote(state,id,index=null,{scripts=0}={}){
  if(!isField(id))return null;
  const level=index===null?0:fieldLevel(state,id,index);
  if(index!==null&&!level)return null;
  const factor=1.65**level;
  const material=FIELD_INFO[id].resource, scaled=n=>Math.min(MAX_STORAGE,Math.round(n*factor));
  const costs={wood:scaled(material==="wood"?15:10)};
  if(material!=="wood")costs[material]=scaled(5);
  const survey=!level&&!surveyedField(state);
  if(survey)costs.wood+=5;
  const gate=classicBuildGate(state,id,level+1,scripts);
  return {costs,land:level||state.economyVersion>=ACADEMY_VERSION?0:1,seconds:Math.min(30*86400,Math.round(2*factor*10)/10)+(survey?2:0),scriptCost:gate.scriptCost,requirements:gate.missing};
}
export function refitFieldWorkers(state){
  const research=Math.min(state.population,state.workers.researchFacility??0);
  state.workers.researchFacility=research;
  const available=Math.max(0,state.population-research);
  const needs=FIELD_BUILDINGS.map(id=>[id,Math.ceil(fieldTarget(state,id))]);
  const total=needs.reduce((sum,[,n])=>sum+n,0), capacity=Math.min(available,total);
  if(total<=capacity){for(const [id,n] of needs)state.workers[id]=n;return;}
  const rows=needs.map(([id,n])=>{const exact=(n/total)*capacity;return [id,Math.floor(exact),exact%1];});
  let remainder=capacity-rows.reduce((sum,[,n])=>sum+n,0);
  rows.sort((a,b)=>b[2]-a[2]);
  for(const [id,n] of rows){state.workers[id]=n+(remainder>0?1:0);remainder--; }
}

export function setFieldProduction(state,id,amount){
  if(!setProduction(state,id,amount))return false;
  if(state.economyVersion>=FIELDS_VERSION)refitFieldWorkers(state);
  return true;
}
