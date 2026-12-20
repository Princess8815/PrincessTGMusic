import {SAVE_KEY} from "./axolotl-civilisation-saves.mjs";
import {readSoloContinue,writeSoloContinue} from "./axolotl-civilisation-solo-files.mjs";
import {restoreCivilisation,serializeCivilisation} from "./axolotl-civilisation-core.mjs";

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
export function freshCampaign(difficulty,now){
  const state=restoreCivilisation(null,now,{upgradeAcademy:true});
  return {id:globalThis.crypto?.randomUUID?.()??("solo-"+now),savedAt:now,worldVersion:2,difficulty,capital:serializeCivilisation(state),empire:{},ai:{}};
}
export function currentCampaign(storage){
  return readSoloContinue(storage,SOLO_CONTINUE)??legacySolo(storage);
}
export function replaceCampaign(storage,snapshot){
  const before=currentCampaign(storage);
  if(before)writeSoloContinue(storage,SOLO_PREVIOUS,before);
  return writeSoloContinue(storage,SOLO_CONTINUE,snapshot);
}
