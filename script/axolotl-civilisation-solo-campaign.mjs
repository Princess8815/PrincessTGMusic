import {createSoloAi} from "./axolotl-civilisation-solo-ai.mjs?v=tile-public-stats-1";
import {hallCells} from "./axolotl-civilisation-planner.mjs";
import {SAVE_KEY} from "./axolotl-civilisation-saves.mjs";
import {readSoloContinue,writeSoloContinue} from "./axolotl-civilisation-solo-files.mjs?v=empire-research-1";
import {restoreCivilisation,serializeCivilisation,setTownPlan} from "./axolotl-civilisation-core.mjs";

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
export function freshCampaign(difficulty,now){
  const state=restoreCivilisation(null,now,{upgradeAcademy:true});
  setTownPlan(state,{hall:2,roads:[0,1,7,8,14,15,16,17,18,19,20]});
  return {id:globalThis.crypto?.randomUUID?.()??("solo-"+now),savedAt:now,worldVersion:2,difficulty,capital:serializeCivilisation(state),empire:{},ai:createSoloAi(difficulty,now)};
}
export function currentCampaign(storage){
  return readSoloContinue(storage,SOLO_CONTINUE)??legacySolo(storage);
}
export function replaceCampaign(storage,snapshot){
  const before=currentCampaign(storage);
  if(before)writeSoloContinue(storage,SOLO_PREVIOUS,before);
  return writeSoloContinue(storage,SOLO_CONTINUE,snapshot);
}
