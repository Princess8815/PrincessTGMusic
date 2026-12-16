import {filterChatProfanity} from "./chat-safety.mjs";

export function safeRpgChatName(value){
 if(typeof value!=="string")return null;
 const name=value.normalize("NFC").trim();
 // A character name is public in this room only. Exclude contact-like text,
 // invisible controls, and strings that could mimic the default member badge.
 if(!name||name.length>24||!/^\p{L}[\p{L}\p{M}\p{N} '’_-]*$/u.test(name)||/^member [a-f0-9]{7}$/i.test(name)||filterChatProfanity(name)!==name)return null;
 return name;
}

export async function readRpgChatName(project,uid,token){
 try{
  const url=new URL("https://firestore.googleapis.com/v1/projects/"+project+"/databases/(default)/documents/users/"+encodeURIComponent(uid)+"/rpgSaves/character");
  url.searchParams.set("mask.fieldPaths","state.character.name");
  const response=await fetch(url.href,{headers:{Authorization:"Bearer "+token},redirect:"manual",signal:AbortSignal.timeout(2200)});
  if(response.status===404)return null;
  if(!response.ok)return undefined;
  return safeRpgChatName((await response.json()).fields?.state?.mapValue?.fields?.character?.mapValue?.fields?.name?.stringValue);
 }catch{return undefined;}
}
