import {createSoloAi} from "./axolotl-civilisation-solo-ai.mjs?v=auto-dungeon-reports-1";
import {DEFAULT_SOLO_PLAN,OLD_SOLO_PLAN,hallCells,normalizeTownPlan} from "./axolotl-civilisation-planner.mjs?v=saved-city-1";
import {SAVE_KEY} from "./axolotl-civilisation-saves.mjs?v=classic-parity-1";
import {readSoloContinue,writeSoloContinue,decodeSoloImport} from "./axolotl-civilisation-solo-files.mjs?v=auto-dungeon-reports-1";
import {restoreCivilisation,serializeCivilisation,setTownPlan} from "./axolotl-civilisation-core.mjs?v=classic-parity-1";

// Only a brand-new campaign gets this stock; continuing a city never grants it again.
export const CLASSIC_STARTER_STOCK=Object.freeze({food:5000,wood:5000,stone:5000,iron:5000,gold:20});
export const SOLO_CONTINUE=SAVE_KEY+":campaign";
export const SOLO_PREVIOUS=SOLO_CONTINUE+":previous";
export const SOLO_TITLE="axolotl-civilisation.html?solo=1";
export const SOLO_CITY="axolotl-civilisation-city.html?server=solo";
export function legacySolo(storage){
  const read=key=>{try{return JSON.parse(storage.getItem(key));}catch{return null;}};
  for(const key of [SAVE_KEY+":fresh-solo",SAVE_KEY]){
    const raw=read(key), capital=raw?.state??raw;
    if(capital?.economyVersion!=null||Object.hasOwn(capital??{},"wood"))return {capital,empire:read(key+":empire")??{},difficulty:"normal",ai:{},savedAt:capital.lastTickAt??Date.now()};
  }
  return null;
}
export function describeSolo(snapshot){
  const city=snapshot?.capital;
  if(!city)return "Campaign ended";
  const level=city.buildings?.townHall??1;
  const size=(snapshot.empire?.cities?.length??0)+1, prestige=Math.max(0,city.prestige??0);
  const layout=hallCells(city.city?.plan?.hall).length>0;
  return "Town Hall "+level+" · "+prestige.toLocaleString("en-US")+" Prestige · "+size+" "+(size===1?"city":"cities")+(layout?" · Saved layout":"");
}
export async function findLegacySoloCopies(storage,{key,loadCloud}={}){
  const read=k=>{try{return JSON.parse(storage.getItem(k));}catch{return null;}};
  const list=[], seen=new Set();
  const push=(label,raw,realm)=>{
    const capital=raw?.state??raw;
    if(!capital||(!Number.isSafeInteger(capital.economyVersion)&&!Object.hasOwn(capital,"wood")))return;
    const empire=realm&&typeof realm==="object"?realm:{};
    const fingerprint=JSON.stringify([capital,empire]);
    if(seen.has(fingerprint))return;seen.add(fingerprint);
    list.push({label,snapshot:{capital,empire,ai:{},difficulty:"normal",savedAt:capital.lastTickAt??Date.now()}});
  };
  if(key){
    push("Earlier city saved on this device",read(key+":fresh-solo"),read(key+":fresh-solo:empire"));
    push("Earlier account copy on this device",read(key),read(key+":empire"));
    push("Backup from before the last city reset",read(key+":solo-backup"),read(key+":empire"));
  }
  push("Earlier browser city",read(SAVE_KEY+":fresh-solo"),read(SAVE_KEY+":fresh-solo:empire"));
  push("Earlier guest city",read(SAVE_KEY),read(SAVE_KEY+":empire"));
  let cloudError=false;
  if(loadCloud){
    let timer;
    try{
      const save=await Promise.race([loadCloud(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("timed out")),5000);})]);
      push("Earlier cloud city",save?.state,read(key+":empire"));
    }catch{cloudError=true;}
    finally{clearTimeout(timer);}
  }
  return {list,cloudError};
}
export {DEFAULT_SOLO_PLAN};
function usablePlan(raw){
  const plan=normalizeTownPlan(raw);
  return plan.hall===null?null:plan;
}
const samePlan=(a,b)=>a?.hall===b?.hall&&a.roads.join()===b.roads.join();
const customPlan=raw=>{
  const plan=usablePlan(raw);
  return plan&&!samePlan(plan,OLD_SOLO_PLAN)?plan:null;
};
const capitalPlan=snapshot=>snapshot?.capital?.city?.plan;
function accountLocalPlan(storage,key){
  if(!key)return null;
  for(const name of [key+":fresh-solo",key,key+":solo-backup"]){
    try{
      const saved=JSON.parse(storage.getItem(name));
      const plan=customPlan((saved?.state??saved)?.city?.plan);
      if(plan)return plan;
    }catch { /* This save is absent or damaged. */ }
  }
  return null;
}
export function savedSoloPlan(storage,{latest=currentCampaign(storage),key}={}){
  return customPlan(capitalPlan(latest))??
    customPlan(capitalPlan(readSoloContinue(storage,SOLO_PREVIOUS)))??
    accountLocalPlan(storage,key)??
    customPlan(capitalPlan(legacySolo(storage)))??
    DEFAULT_SOLO_PLAN;
}
export function repairFreshSoloPlan(storage,campaign){
  const capital=campaign?.capital;
  // Replace only the shipped placeholder, never a player's own design.
  if(!capital?.city||!samePlan(usablePlan(capital.city.plan),OLD_SOLO_PLAN))return campaign;
  const plan=savedSoloPlan(storage,{latest:campaign});
  const reserved=new Set([...hallCells(plan.hall),...plan.roads]);
  const occupied=Object.keys(capital.city.lots??{}).filter(key=>capital.city.lots[key]?.id).map(Number);
  if(capital.construction?.plot>0)occupied.push(capital.construction.plot);
  if(occupied.some(plot=>reserved.has(plot-1)))return campaign;
  return {...campaign,capital:{...capital,city:{...capital.city,plan}}};
}
export function freshCampaign(difficulty,now,layout=DEFAULT_SOLO_PLAN){
  const state=restoreCivilisation(null,now,{upgradeAcademy:true});
  Object.assign(state.resources,CLASSIC_STARTER_STOCK);
  setTownPlan(state,usablePlan(layout)??DEFAULT_SOLO_PLAN);
  return {id:globalThis.crypto?.randomUUID?.()??("solo-"+now),savedAt:now,worldVersion:2,difficulty,capital:serializeCivilisation(state),empire:{},ai:createSoloAi(difficulty,now)};
}
export function currentCampaign(storage){
  const saved=readSoloContinue(storage,SOLO_CONTINUE);
  if(saved)return saved;
  try{
    const value=storage.getItem(SOLO_CONTINUE);
    if(value)return decodeSoloImport(value);
  }catch{}
  return legacySolo(storage);
}
export function replaceCampaign(storage,snapshot){
  const before=currentCampaign(storage);
  if(before)writeSoloContinue(storage,SOLO_PREVIOUS,before);
  return writeSoloContinue(storage,SOLO_CONTINUE,snapshot);
}
