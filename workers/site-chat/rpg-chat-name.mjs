import {portraitFields,safeRpgChatPortrait} from "../../script/rpg-chat-cosmetics.mjs";
import {filterChatProfanity} from "./chat-safety.mjs";

export function safeRpgChatName(value){
 if(typeof value!=="string")return null;
 const name=value.normalize("NFC").trim();
 // A character name is public in this room only. Exclude contact-like text,
 // invisible controls, and strings that could mimic the default member badge.
 if(!name||name.length>24||!/^\p{L}[\p{L}\p{M}\p{N} '’_-]*$/u.test(name)||/^member [a-f0-9]{7}$/i.test(name)||filterChatProfanity(name)!==name)return null;
 return name;
}

export async function readRpgChatProfile(project,uid,token,saveId="character"){
 if(!["character","character2","character3"].includes(saveId))return undefined;
 try{
  const url=new URL("https://firestore.googleapis.com/v1/projects/"+project+"/databases/(default)/documents/users/"+encodeURIComponent(uid)+"/rpgSaves/"+saveId);
  for(const field of ["name",...portraitFields])url.searchParams.append("mask.fieldPaths","state.character."+field);
  const response=await fetch(url.href,{headers:{Authorization:"Bearer "+token},redirect:"manual",signal:AbortSignal.timeout(2200)});
  if(response.status===404)return {name:null,portrait:null};
  if(!response.ok)return undefined;
  const fields=(await response.json()).fields?.state?.mapValue?.fields?.character?.mapValue?.fields;
  const portrait=Object.fromEntries(portraitFields.map(key=>[key,key==="blush"?fields?.[key]?.booleanValue:fields?.[key]?.stringValue]));
  return {name:safeRpgChatName(fields?.name?.stringValue),portrait:safeRpgChatPortrait(portrait)};
 }catch{return undefined;}
}
