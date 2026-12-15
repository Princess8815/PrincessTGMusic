const MAX_SECONDS=600;
const MAX_CLIPS=24;
const MAX_AUDIO_BYTES=110_000_000;
const MAX_CAPTIONS=1500;
const MAX_CUE_LENGTH=400;
const LABELS={voice:"Dialogue",music:"Music",sfx:"Sound effects"};
export const productionTracks=Object.keys(LABELS);
export const productionLimits=Object.freeze({seconds:MAX_SECONDS,clips:MAX_CLIPS,bytes:MAX_AUDIO_BYTES});
export const productionTrackLabel=lane=>LABELS[lane];
const toMs=n=>Math.round(n*1000);
export function cleanProductionCues(cues,{length=MAX_SECONDS}={}){
 if(!Array.isArray(cues)||cues.length>MAX_CAPTIONS)throw Error("Use up to "+MAX_CAPTIONS+" caption cues.");
 const cap=toMs(length);
 return cues.map((cue,i)=>{
   if(!cue||typeof cue.start!=="number"||typeof cue.end!=="number"||!Number.isFinite(cue.start)||!Number.isFinite(cue.end))throw Error("Caption "+(i+1)+" needs valid times.");
   const raw=String(cue.text??"").replace(/[\x00-\x08\x0b-\x1f\x7f]/g,"").replace(/[\r\n]/g," ").replace(/\s+/g," ").trim();
   if(!raw||raw.length>MAX_CUE_LENGTH)throw Error("Caption "+(i+1)+" must be 1–"+MAX_CUE_LENGTH+" characters.");
   const start=toMs(cue.start),end=toMs(cue.end);
   if(start<0||end<=start||end>cap)throw Error("Caption "+(i+1)+" must fit inside the project.");
   return {start:start/1000,end:end/1000,text:raw};
 }).sort((a,b)=>a.start-b.start||a.end-b.end);
}
export function parseProductionCues(text,opts){
 if(typeof text!=="string"||text.length>700_000)throw Error("This caption list is too large.");
 return cleanProductionCues(text.split(/\r?\n/).filter(l=>l.trim()).map((line,i)=>{
  const m=line.match(/^\s*(\d{1,3}(?:\.\d{1,3})?)\s*(?:-->|[-–])\s*(\d{1,3}(?:\.\d{1,3})?)\s+(.+)$/);
  if(!m)throw Error("Caption line "+(i+1)+" should look like: 0.000 --> 2.500 Your text");
  return {start:Number(m[1]),end:Number(m[2]),text:m[3]};
 }),opts);
}
export function productionCuesText(cues){
 return cleanProductionCues(cues).map(({start,end,text})=>start.toFixed(3)+" --> "+end.toFixed(3)+" "+text).join("\n");
}
function stamp(seconds,separator){
 const t=toMs(seconds),d=Math.floor(t/3600000),m=Math.floor(t/60000)%60,s=Math.floor(t/1000)%60;
 return [d,m,s].map(n=>String(n).padStart(2,"0")).join(":")+separator+String(t%1000).padStart(3,"0");
}
export function productionSubtitle(cues,format){
 if(format!=="srt"&&format!=="vtt")throw Error("Choose SRT or VTT.");
 const isVtt=format==="vtt", sep=isVtt?".":",";
 // Encode VTT metacharacters so user text is not interpreted as formatting.
 const c=cleanProductionCues(cues);
 if(!c.length)throw Error("Add at least one caption first.");
 return (isVtt?"WEBVTT\n\n":"")+c.map(({start,end,text},i)=>(isVtt?"":i+1+"\n")+stamp(start,sep)+" --> "+stamp(end,sep)+"\n"+(isVtt?text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"):text.replace(/[<>]/g,x=>x==="<"?"‹":"›"))+"\n").join("\n");
}
export function productionCuesFromWords(words,{length=MAX_SECONDS,maxWords=7,maxSpan=3}={}){
 if(!Array.isArray(words)||words.length>20000)throw Error("ElevenLabs did not return supported word timings.");
 const cues=[];let current;
 function flush(){if(current){cues.push({start:current.start,end:current.end,text:current.text});current=null;}}
 for(const x of words){
  if(!x||typeof x.text!=="string"||typeof x.start!=="number"||typeof x.end!=="number"||!Number.isFinite(x.start)||!Number.isFinite(x.end))continue;
  const text=x.text.trim(),start=Math.max(0,x.start),end=Math.min(length,x.end);
  if(!text||toMs(end)<=toMs(start)||start>=length)continue;
  if(current&&(start<current.start||current.words>=maxWords||end-current.start>maxSpan||start-current.end>.65||current.text.length+text.length+1>MAX_CUE_LENGTH))flush();
  if(!current)current={start,end,text,words:1};
  else{current.text+=/^[.,!?;:]/.test(text)?"": " ";current.text+=text;current.end=Math.max(current.end,end);current.words++;}
 }
 flush();
 if(!cues.length)throw Error("No usable spoken-word timings were returned for this clip.");
 return cleanProductionCues(cues,{length});
}
export function validateProductionClip(clip){
 if(!clip||!Object.hasOwn(LABELS,clip.lane))throw Error("Choose a valid track.");
 const {at,offset,length,sourceLength,gain,fadeIn=0,fadeOut=0}=clip;
 for(const n of [at,offset,length,sourceLength,gain,fadeIn,fadeOut])if(typeof n!=="number"||!Number.isFinite(n))throw Error("Enter times and volume as numbers.");
 if(at<0||offset<0||length<=0||sourceLength<=0||toMs(offset+length)>toMs(sourceLength))throw Error("The trimmed clip must fit inside its source.");
 if(at+length>MAX_SECONDS+.0001)throw Error("Preview timelines are limited to ten minutes.");
 if(gain<0||gain>2||fadeIn<0||fadeOut<0||fadeIn+fadeOut>length)throw Error("Use volume from 0–2 and fades that fit in the clip.");
 return {...clip,fadeIn,fadeOut};
}
export function editProductionClipByCue(source,index,mode,id){
 const clip=validateProductionClip(source),cue=clip.cues?.[index];
 if(!cue||typeof id!=="function")throw Error("Choose a transcript passage first.");
 const from=Math.max(clip.offset,cue.start),to=Math.min(clip.offset+clip.length,cue.end),limit=clip.offset+clip.length;
 if(toMs(to)<=toMs(from))throw Error("This passage is outside the current clip.");
 const make=(offset,end,idValue)=>validateProductionClip({...clip,id:idValue,at:clip.at+(offset-clip.offset),offset,length:end-offset,
  fadeIn:offset===clip.offset?Math.min(clip.fadeIn,end-offset):0,
  fadeOut:end===limit?Math.min(clip.fadeOut,end-offset-(offset===clip.offset?Math.min(clip.fadeIn,end-offset):0)):0});
 if(mode==="keep")return [make(from,to,clip.id)];
 if(mode!=="remove")throw Error("Choose Keep or Remove.");
 const next=[];
 if(toMs(from)>toMs(clip.offset))next.push(make(clip.offset,from,clip.id));
 if(toMs(to)<toMs(limit))next.push(make(to,limit,next.length?id():clip.id));
 return next;
}
export function productionPlan(clips,lanes=productionTracks){
 if(!Array.isArray(clips)||clips.length>MAX_CLIPS)throw Error("Use up to "+MAX_CLIPS+" clips per project.");
 const all=clips.map(validateProductionClip);
 const duration=Math.max(0,...all.map(c=>c.at+c.length));
 if(!duration)throw Error("Add a clip first.");
 return {duration,clips:all.filter(c=>lanes.includes(c.lane)&&!c.muted)};
}
export function productionVideoClips({audioId,title,at=0,duration,cues,id}){
 if(typeof id!=="function"||typeof audioId!=="string"||!Number.isFinite(at)||at<0||!Number.isFinite(duration)||duration<=0||duration>MAX_SECONDS)throw Error("Invalid timeline handoff.");
 const rows=[{id:id(),asset:audioId,start:at,duration,track:"Music",offset:0,volume:1,transition:"None",title}];
 for(const cue of cleanProductionCues(cues,{length:duration}))
  rows.push({id:id(),start:at+cue.start,duration:cue.end-cue.start,track:"Text",offset:0,volume:1,transition:"None",position:"bottom",text:cue.text});
 return rows;
}
export function validateProductionHandoff({blob,title,cues,duration}){
 if(!(blob instanceof Blob)||blob.type!=="audio/wav"||blob.size<44||blob.size>MAX_AUDIO_BYTES||!Number.isFinite(duration)||duration<=0||duration>MAX_SECONDS)
  throw Error("The audio is not a supported private timeline export.");
 return {blob,title:String(title??"").replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,150)||"Starlight Voice Studio",cues:cleanProductionCues(cues,{length:duration}),duration};
}
const DB="starlight-member-production-v1",KEY="video-handoff",TEMPLATES="templates";
const TTL=3600000;
let db;
function assertUid(uid){if(typeof uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error("Sign in with a real PrincessTG account.");}
function connect(){
 if(!db)db=new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB,2);
  request.onupgradeneeded=()=>{
   for(const key of [KEY,TEMPLATES])if(!request.result.objectStoreNames.contains(key))request.result.createObjectStore(key);
  };
  request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();db=null;};resolve(request.result);};
  request.onerror=()=>reject(request.error||Error("Device storage is unavailable."));
  request.onblocked=()=>reject(Error("Close another Starlight tab and retry."));
 }).catch(e=>{db=null;throw e;});
 return db;
}
async function transact(mode,work,store=KEY){
 const x=await connect();
 return new Promise((resolve,reject)=>{
  const t=x.transaction(store,mode),r=work(t.objectStore(store));
  t.oncomplete=()=>resolve(r.result);
  t.onabort=t.onerror=()=>reject(t.error||Error("Device storage could not finish."));
 });
}
export async function putProductionHandoff(uid,value){
 assertUid(uid);
 const clean=validateProductionHandoff(value),id=crypto.randomUUID();
 await transact("readwrite",s=>s.put({...clean,id,expiresAt:Date.now()+TTL},uid));
 return id;
}
export async function readProductionHandoff(uid){
 assertUid(uid);
 const row=await transact("readonly",s=>s.get(uid));
 if(!row)return null;
 if(row.expiresAt<=Date.now()){await removeProductionHandoff(uid,row.id);return null;}
 return {...validateProductionHandoff(row),id:row.id};
}
export async function removeProductionHandoff(uid,id){
 assertUid(uid);if(typeof id!=="string")return;
 // Compare in the same transaction so a newer handoff in another tab is kept.
 const x=await connect();
 return new Promise((resolve,reject)=>{
  const t=x.transaction(KEY,"readwrite"),s=t.objectStore(KEY),r=s.get(uid);
  r.onsuccess=()=>{if(r.result?.id===id)s.delete(uid);};
  t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error||Error("Device storage could not finish."));
 });
}

const TEMPLATE_LIMIT=8,TEMPLATE_BYTES=60_000_000;
const safeTitle=(v,max)=>String(v??"").replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,max);
export function validateProductionTemplate({name,title="",caption="",clips}){
 name=safeTitle(name,80);
 if(!name)throw Error("Give this template a name.");
 const plan=productionPlan(clips),media=new Set();
 if(typeof caption!=="string")throw Error("Invalid template captions.");
 parseProductionCues(caption,{length:plan.duration});
 const clean=clips.map(raw=>{
  const p=validateProductionClip(raw);
  if(!(p.blob instanceof Blob)||!p.blob.size)throw Error("This template is missing a source audio file.");
  media.add(p.blob);
  const {lane,at,offset,length,sourceLength,gain,fadeIn,fadeOut,blob}=p;
  return {title:safeTitle(p.title,100)||productionTrackLabel(lane),lane,at,offset,length,sourceLength,gain,fadeIn,fadeOut,blob,muted:!!p.muted,cues:cleanProductionCues(p.cues||[],{length:sourceLength})};
 });
 if([...media].reduce((n,x)=>n+x.size,0)>TEMPLATE_BYTES)throw Error("Use under 60 MB of audio per saved template.");
 return {name,title:safeTitle(title,150),caption,clips:clean};
}
export async function listProductionTemplates(uid){
 assertUid(uid);const rows=await transact("readonly",s=>s.get(uid),TEMPLATES)||[];
 return rows.map(r=>({id:r.id,name:r.name})).sort((a,b)=>a.name.localeCompare(b.name));
}
export async function readProductionTemplate(uid,id){
 assertUid(uid);const rows=await transact("readonly",s=>s.get(uid),TEMPLATES)||[],row=rows.find(x=>x.id===id);
 return row?validateProductionTemplate(row):null;
}
async function changeTemplates(uid,update){
 assertUid(uid);const x=await connect();
 return new Promise((resolve,reject)=>{
  const t=x.transaction(TEMPLATES,"readwrite"),s=t.objectStore(TEMPLATES),r=s.get(uid);
  let failure,result;
  r.onsuccess=()=>{try{const next=update(r.result||[]);result=next.result;s.put(next.rows,uid);}catch(e){failure=e;t.abort();}};
  t.oncomplete=()=>resolve(result);t.onabort=t.onerror=()=>reject(failure||t.error||Error("Device storage couldn’t save this template."));
 });
}
export async function addProductionTemplate(uid,value){
 const clean=validateProductionTemplate(value),id=crypto.randomUUID();
 return changeTemplates(uid,rows=>{
  if(rows.length>=TEMPLATE_LIMIT)throw Error("This browser can save up to eight templates for this account. Remove one first.");
  return {rows:[...rows,{...clean,id}],result:id};
 });
}
export async function removeProductionTemplate(uid,id){
 return changeTemplates(uid,rows=>({rows:rows.filter(x=>x.id!==id)}));
}
