import {classicConstructionEnabled,classicConstructionSeconds} from "./axolotl-civilisation-classic-construction.mjs";
import {classicBuildGate} from "./axolotl-civilisation-build-requirements.mjs?v=decade-scripts-1";
import {FIELD_BUILDINGS,fieldsUsed,fieldsAllowed,productionPercent,setProduction,TOWN_HALL_MAX} from "./axolotl-civilisation-town-hall.mjs?v=field-cap-1";
import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs";
import {fieldCrew,fieldCrewTotal,CLASSIC_WORKERS_PER_CREW,CLASSIC_HOURLY_OUTPUT_PER_CREW,CLASSIC_CAPACITY_PER_CREW} from "./axolotl-civilisation-classic-resources.mjs?v=hourly-field-output-1";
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
export {fieldCrew};
export const fieldWorkersPerCrew=(state,id)=>state.classicResources?CLASSIC_WORKERS_PER_CREW[id]:1;
export const fieldOutputPerWorker=(state,id)=>state.classicResources?CLASSIC_HOURLY_OUTPUT_PER_CREW/(3600*CLASSIC_WORKERS_PER_CREW[id]):FIELD_INFO[id].base;
export const fieldCapacity=(state,id)=>Math.min(Number.MAX_SAFE_INTEGER,fieldCrewTotal(state,id)*fieldWorkersPerCrew(state,id));
export const fieldStats=(state,id,level)=>({
  workers:Math.min(Number.MAX_SAFE_INTEGER,fieldCrew(level)*fieldWorkersPerCrew(state,id)),
  output:fieldCrew(level)*(state.classicResources?CLASSIC_HOURLY_OUTPUT_PER_CREW:FIELD_INFO[id].base),
  capacity:state.classicResources?Math.min(MAX_STORAGE,fieldCrew(level)*CLASSIC_CAPACITY_PER_CREW):0,
});
export const fieldTarget=(state,id)=>fieldCapacity(state,id)*productionPercent(state,FIELD_INFO[id].resource)/100;
export const surveyedField=state=>fieldsUsed(state.buildings)<fieldsAllowed(state);
export function fieldSlotRequirement(state){
  if(state.economyVersion<ACADEMY_VERSION||surveyedField(state))return "";
  const required=Math.floor((fieldsUsed(state.buildings)-10)/3)+1;
  return required<=TOWN_HALL_MAX?"Upgrade Town Hall to level "+required+" to unlock more plots.":"The city has reached its 40-plot limit. Free a plot to build another field.";
}
export function plotQuote(state,id,index=null,{scripts=0}={}){
  if(!isField(id))return null;
  const level=index===null?0:fieldLevel(state,id,index);
  if(index!==null&&!level)return null;
  const factor=1.65**level;
  const material=FIELD_INFO[id].resource, scaled=n=>Math.min(MAX_STORAGE,Math.round(n*factor));
  const costs={wood:scaled(material==="wood"?15:10)};
  if(material!=="wood")costs[material]=scaled(5);
  const slotLock=level?"":fieldSlotRequirement(state);
  const survey=!level&&!slotLock&&!surveyedField(state);
  if(survey)costs.wood+=5;
  const gate=classicBuildGate(state,id,level+1,scripts);
  const baseSeconds=classicConstructionEnabled(state)?classicConstructionSeconds(id,level+1):null;
  return {costs,land:level||state.economyVersion>=ACADEMY_VERSION?0:1,seconds:baseSeconds??(Math.min(30*86400,Math.round(2*factor*10)/10)+(survey?2:0)),scriptCost:gate.scriptCost,requirements:gate.missing,...(slotLock?{slotLock}:{})};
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
