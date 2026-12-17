const letters={a:"[a@4]",s:"[s$5]",i:"[i1!]",u:"[uüv]",o:"[o0]",e:"[e3]",t:"[t7+]"};
const separator="[\\s._*~·-]{0,3}";
const variants=["motherfucker","motherfucking","fucking","fucker","fucked","fucks","fuck","fck","fk","fuk","bullshit","shitting","shitty","shits","shit","bitches","bitch","asshole","bastard","damn","dick","cunt"];
const profanity=new RegExp("(?<![\\p{L}\\p{N}_])(?:"+variants.map(word=>[...word].map(c=>(letters[c]||c)+"{1,3}").join(separator)).join("|")+")(?![\\p{L}\\p{N}_])","giu");
export function filterChatProfanity(text){
 return text.replace(profanity,match=>"*".repeat([...match].length));
}
export async function verifiedAdultForChat(project,uid,token,now=Date.now()){
 // Read only this account's declared birth date, using its own Firebase token.
 // Unknown or inaccessible ages always stay filtered. Never return the date.
 try{
  const url=new URL("https://firestore.googleapis.com/v1/projects/"+project+"/databases/(default)/documents/accountRegistration/"+encodeURIComponent(uid));
  url.searchParams.set("mask.fieldPaths","birthDate");
  const response=await fetch(url.href,{headers:{Authorization:"Bearer "+token},redirect:"manual",signal:AbortSignal.timeout(2200)});
  if(!response.ok)return false;
  return adultAt((await response.json()).fields?.birthDate?.timestampValue,now);
 }catch{return false;}
}
export function adultAt(birthDate,now=Date.now()){
 if(typeof birthDate!=="string")return false;
 const date=new Date(birthDate);
 if(!Number.isFinite(date.getTime())||date.getUTCFullYear()<1900)return false;
 date.setUTCFullYear(date.getUTCFullYear()+18);
 return date.getTime()<=now;
}
