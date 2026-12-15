import {normalizeSongTitle} from "./episode-studio.mjs";
const MAX_PARTS=12;
const MAX_SPEECH=5;
const label=s=>String(s??"").replace(/[\[\]\r\n]/g," ").replace(/\s+/g," ").trim();
const norm=s=>label(s).toLowerCase();
export const memberVoiceTag=({id,name})=>"[Voice: "+id+" | "+label(name)+"]";
export const memberSongTag=({id,title})=>"[Song: "+id+" | "+label(title)+"]";
export function autoTagMemberScript(script,voices,defaultId){
 const selected=voices.find(v=>v.id===defaultId);
 if(!selected)throw Error("Choose a voice first.");
 let hasVoice=false;
 return String(script).split(/\r?\n/).flatMap(line=>{
  if(!line.trim())return [line];
  if(/^\s*\[(?:song|audio)\s*:/i.test(line)){return [line];}
  if(/^\s*\[[^\]]+\]/.test(line)){hasVoice=true;return [line];}
  const speaker=line.match(/^\s*([^:\[\]]{1,90}):\s*(.*)$/);
  const matches=speaker?voices.filter(v=>norm(v.name)===norm(speaker[1])):[];
  if(matches.length===1){hasVoice=true;return [memberVoiceTag(matches[0])+(speaker[2]?" "+speaker[2]:"")];}
  if(!hasVoice){hasVoice=true;return [memberVoiceTag(selected),line];}
  return [line];
 }).join("\n");
}
export function parseMemberScript(script,{voices,songs,defaultId,maxCharacters=1000}){
 if(!voices.some(v=>v.id===defaultId))throw Error("Choose a voice from your workspace.");
 const parts=[];
 let voiceId=defaultId, lines=[];
 const flush=()=>{
  const text=lines.join("\n").trim();lines=[];
  if(text)parts.push({type:"speech",voiceId,text});
 };
 const find=(rows,tag,normFn,kind)=>{
  const id=tag.split("|")[0].trim(), exact=rows.find(a=>a.id===id);
  if(exact)return exact;
  const matches=rows.filter(a=>normFn(a.name??a.title)===normFn(tag));
  if(matches.length!==1)throw Error("Unknown or ambiguous "+kind+": "+label(tag)+". Use the picker to insert its tag.");
  return matches[0];
 };
 for(const line of String(script).split(/\r?\n/)){
  const match=line.match(/^\s*\[([^\]]+)\]\s*(.*)$/);
  if(!match){lines.push(line);continue;}
  const tag=match[1].trim(),rest=match[2];
  const song=tag.match(/^(?:song|audio)\s*:\s*(.*)$/i), voice=tag.match(/^voice\s*:\s*(.*)$/i);
  if(song){
   if(rest.trim())throw Error("Put song tags on their own line.");
   flush();const track=find(songs,song[1],normalizeSongTitle,"local song");parts.push({type:"song",id:track.id});
  }else if(voice||voices.some(v=>norm(v.name)===norm(tag))){
   flush();voiceId=find(voices,voice?voice[1]:tag,norm,"voice").id;if(rest.trim())lines.push(rest);
  }else{
   throw Error("Unknown tag: "+label(tag)+". Use Insert voice or Insert song.");
  }
 }
 flush();
 if(!parts.length)throw Error("Enter a script or insert a local song.");
 const speech=parts.filter(p=>p.type==="speech");
 if(parts.length>MAX_PARTS||speech.length>MAX_SPEECH)throw Error("Use up to 12 parts and 5 spoken sections per preview.");
 if(speech.reduce((n,p)=>n+[...p.text].length,0)>maxCharacters)throw Error("Use up to "+maxCharacters.toLocaleString()+" spoken characters per preview.");
 return parts;
}

export function memberDraftStorage(storage,uid){
 if(typeof uid!=="string"||!uid||uid.length>128)throw Error("Sign in to save a local script draft.");
 const key="ptg-member-script-draft-v1:"+uid;
 return {
  read(){const val=storage.getItem(key);return val?.slice(0,7000)??"";},
  save(script){if(typeof script!=="string"||script.length>7000)throw Error("Use a script up to 7,000 characters including tags.");if(script)storage.setItem(key,script);else storage.removeItem(key);}
 };
}
