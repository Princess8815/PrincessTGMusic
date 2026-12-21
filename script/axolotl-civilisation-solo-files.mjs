import {restoreAutoDungeon} from "./axolotl-civilisation-auto-dungeon.mjs?v=auto-dungeon-reports-1";
import {normalizeSharedResearch} from "./axolotl-civilisation-shared-research.mjs?v=classic-parity-1";
import {restoreHeroLoyalty} from "./axolotl-civilisation-hero-loyalty.mjs?v=1";
import {restoreMayorCaptives} from "./axolotl-civilisation-mayors.mjs?v=classic-parity-1";
import {normalizeSoloClock} from "./axolotl-civilisation-solo-clock.mjs?v=normal-protection-1";
import {WORLD_SIZE,CITY_SECTORS,barbarianTile} from "./axolotl-civilisation-world-map.mjs?v=classic-parity-1";

export const SOLO_FILE_EXTENSION=".axociv";
export const SOLO_FILE_FORMAT="axolotl-civilisation-solo";
const VERSION=1, MAX_BYTES=8*1024*1024, MAX_NODES=500000;
const DIFFICULTIES=["peaceful","easy","normal","hard"];
const FORBIDDEN=new Set(["__proto__","constructor","prototype"]);
const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const int=(value,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const error=message=>new Error(message);
const invalid=()=>error("This file isn't a valid Axolotl Civilisation Solo save.");
function checkTree(value){
  const stack=[[value,0]], seen=new WeakSet();
  let count=0;
  while(stack.length){
    const [node,depth]=stack.pop();
    if(++count>MAX_NODES||depth>48)throw invalid();
    if(node===null||typeof node==="string"||typeof node==="boolean"||typeof node==="number"&&Number.isFinite(node))continue;
    if(typeof node!=="object"||seen.has(node))throw invalid();
    if(!Array.isArray(node)&&Object.getPrototypeOf(node)!==Object.prototype&&Object.getPrototypeOf(node)!==null)throw invalid();
    seen.add(node);
    for(const key of Object.keys(node)){
      if(FORBIDDEN.has(key))throw invalid();
      stack.push([node[key],depth+1]);
    }
  }
}
function homeOf(home){
  if(!record(home)||!int(home.x,0,CITY_SECTORS-1)||!int(home.y,0,CITY_SECTORS-1)||!int(home.region,1))throw invalid();
  const normalized={x:home.x,y:home.y,region:home.region};
  if(home.worldX!==undefined||home.worldY!==undefined){
    if(!int(home.worldX,0,WORLD_SIZE-1)||!int(home.worldY,0,WORLD_SIZE-1))throw invalid();
    Object.assign(normalized,{worldX:home.worldX,worldY:home.worldY});
  }
  if(barbarianTile(home.npc))normalized.npc=home.npc;
  if(home.settlement===true)normalized.settlement=true;
  if(int(home.plainLevel,1,10))normalized.plainLevel=home.plainLevel;
  if(typeof home.ancient==="string"&&/^ancient-(12|14|16|18)-[1-7]$/.test(home.ancient))normalized.ancient=home.ancient;
  return normalized;
}
function normalizedSnapshot(snapshot){
  if(!record(snapshot))throw invalid();
  const {savedAt,difficulty="normal",capital,empire,ai}=snapshot,gameOver=snapshot.gameOver===true;
  if(!int(savedAt,0,8.64e15)||!DIFFICULTIES.includes(difficulty)||!(record(capital)||(capital===null&&gameOver))||!record(empire)||!record(ai))throw invalid();
  const {id,reports,attacksWon,rivalMarches,settlement,ancients,victory,territory,abandoned,worldVersion}=snapshot;
  for(const key of ["marketplaces","marketReports","prizeWheel","reliefAid","cityTransfers"])if(snapshot[key]!==undefined&&!record(snapshot[key]))throw invalid();
  if(abandoned!==undefined&&!record(abandoned))throw invalid();
  if(territory!==undefined&&!record(territory))throw invalid();
  if(ancients!==undefined&&!record(ancients))throw invalid();
  if(victory!==undefined&&(!record(victory)||!int(victory.at,1,8.64e15)))throw invalid();
  if(settlement!==undefined&&settlement!==null&&!record(settlement))throw invalid();
  if(rivalMarches!==undefined&&!record(rivalMarches))throw invalid();
  if(attacksWon!==undefined&&!int(attacksWon,0))throw invalid();
  if(id!==undefined&&(typeof id!=="string"||!/^[A-Za-z0-9-]{1,80}$/.test(id)))throw invalid();
  if(reports!==undefined&&!record(reports))throw invalid();
  if(snapshot.mayorCaptives!==undefined&&!Array.isArray(snapshot.mayorCaptives))throw invalid();
  const mayorCaptives=restoreMayorCaptives(snapshot.mayorCaptives);
  if(snapshot.heroLoyalty!==undefined&&!record(snapshot.heroLoyalty))throw invalid();
  const heroLoyalty=Object.fromEntries(Object.entries(snapshot.heroLoyalty??{}).filter(([id,row])=>/^\d{1,16}$/.test(id)&&record(row)).map(([id,row])=>[id,restoreHeroLoyalty(row)]));
  if(snapshot.sharedResearch!==undefined&&!record(snapshot.sharedResearch))throw invalid();
  const sharedResearch=snapshot.sharedResearch===undefined?null:normalizeSharedResearch(snapshot.sharedResearch);
  const clock=normalizeSoloClock(snapshot.clock,savedAt);
  const auto=restoreAutoDungeon(snapshot.autoDungeon);
  const autoDungeon=auto&&int(snapshot.autoDungeon?.origin,1)?{...auto,origin:snapshot.autoDungeon.origin}:null;
  return {savedAt,difficulty,capital,empire,ai,...Object.fromEntries(["marketplaces","marketReports","prizeWheel","reliefAid","cityTransfers"].filter(k=>snapshot[k]!==undefined).map(k=>[k,snapshot[k]])),...(clock?{clock}:{}),...(autoDungeon?{autoDungeon}:{}),...(sharedResearch?{sharedResearch}:{}),...(Object.keys(heroLoyalty).length?{heroLoyalty}:{}),...(mayorCaptives.length?{mayorCaptives}:{}),...(gameOver?{gameOver:true}:{}),...(snapshot.home!==undefined?{home:homeOf(snapshot.home)}:{}),
    ...(id!==undefined?{id}:{}),...(reports!==undefined?{reports}:{}),...(attacksWon!==undefined?{attacksWon}:{}),...(rivalMarches!==undefined?{rivalMarches}:{}),...(settlement!==undefined?{settlement}:{}),...(ancients!==undefined?{ancients}:{}),...(victory!==undefined?{victory}:{}),...(territory!==undefined?{territory}:{}),...(abandoned!==undefined?{abandoned}:{}),...(worldVersion===2?{worldVersion}:{})};
}
function checkSize(text){
  if(typeof text!=="string")throw invalid();
  if(text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)throw error("That Solo save file is too large.");
}
export function encodeSoloFile(snapshot){
  // Check the serialized tree so references reused by the live simulation are
  // represented as independent JSON values and undefined optional fields are omitted.
  const value=normalizedSnapshot(snapshot);
  let text;
  try{text=JSON.stringify({format:SOLO_FILE_FORMAT,version:VERSION,server:"solo",...value});}catch{throw invalid();}
  checkSize(text);
  decodeSoloFile(text);
  return text;
}
export function decodeSoloFile(text){
  checkSize(text);
  let data;
  try{data=JSON.parse(text.replace(/^\uFEFF/,""));}catch{throw invalid();}
  if(!record(data)||data.format!==SOLO_FILE_FORMAT||data.server!=="solo")throw invalid();
  if(data.version!==VERSION)throw error("This Solo save was made with an unsupported save format.");
  checkTree(data);
  return normalizedSnapshot(data);
}
// Only the original Solo launcher uses this compatibility path. A migrated
// client save is never accepted by server-verified campaigns.
export function decodeSoloImport(text){
  try{return decodeSoloFile(text);}catch(cause){
    checkSize(text);
    let value;
    try{value=JSON.parse(text.replace(/^\uFEFF/,""));}catch{throw cause;}
    if(!record(value)||Object.hasOwn(value,"format")||Object.hasOwn(value,"server"))throw cause;
    checkTree(value);
    const capital=value.capital??value.state??value;
    if(!record(capital)||!int(capital.economyVersion,3,100)||!record(capital.resources))throw cause;
    const savedAt=value.savedAt??capital.lastTickAt;
    if(!int(savedAt,0,8.64e15))throw cause;
    const snapshot=value.capital?{...value,capital,savedAt,empire:value.empire??{},ai:value.ai??{}}:
      {capital,savedAt,empire:record(value.empire)?value.empire:{},ai:{},difficulty:"normal"};
    return decodeSoloFile(encodeSoloFile(snapshot));
  }
}
export async function loadSoloFile(file){
  if(!file||typeof file.text!=="function")throw error("Choose an .axociv Solo save file.");
  if(file.size>MAX_BYTES)throw error("That Solo save file is too large.");
  return decodeSoloImport(await file.text());
}
export function readSoloContinue(storage,key){
  try{const raw=storage.getItem(key);return raw===null?null:decodeSoloFile(raw);}catch{return null;}
}
export function writeSoloContinue(storage,key,snapshot){
  const text=encodeSoloFile(snapshot);
  storage.setItem(key,text);
  return decodeSoloFile(text);
}
export function soloFilename(savedAt=Date.now()){
  const stamp=new Date(savedAt).toISOString().slice(0,19).replace(/[:T]/g,"-");
  return "Axolotl-Civilisation-"+stamp+SOLO_FILE_EXTENSION;
}
export async function saveSoloFile(snapshot,{handle=null,filename=soloFilename(snapshot.savedAt),win=globalThis}={}){
  const text=encodeSoloFile(snapshot), name=filename.toLowerCase().endsWith(SOLO_FILE_EXTENSION)?filename:filename+SOLO_FILE_EXTENSION;
  let target=handle;
  if(!target&&typeof win.showSaveFilePicker==="function"){
    try{
      target=await win.showSaveFilePicker({id:"axolotl-civilisation",suggestedName:name,
        types:[{description:"Axolotl Civilisation Solo save",accept:{"application/octet-stream":[SOLO_FILE_EXTENSION]}}]});
    }catch(cause){
      if(cause?.name==="AbortError")return {handle:null,filename:name,method:"cancelled"};
      if(!["SecurityError","NotAllowedError","NotSupportedError"].includes(cause?.name))throw cause;
      // Some embedded or privacy-restricted browsers expose but block the picker.
    }
  }
  if(target){
    const stream=await target.createWritable();
    try{
      await stream.write(text);
      await stream.close();
    }catch(cause){
      try{await stream.abort();}catch{/* preserve the original save failure */}
      throw cause;
    }
    return {handle:target,filename:target.name||name,method:"file"};
  }
  if(!win.document||!win.URL?.createObjectURL||!win.Blob)throw error("This browser cannot download Solo save files.");
  const url=win.URL.createObjectURL(new win.Blob([text],{type:"application/octet-stream"}));
  const link=win.document.createElement("a");
  try{
    link.href=url;link.download=name;
    win.document.body.append(link);
    link.click();
  }finally{
    link.remove();
    win.setTimeout(()=>win.URL.revokeObjectURL(url),1500);
  }
  return {handle:null,filename:name,method:"download"};
}
