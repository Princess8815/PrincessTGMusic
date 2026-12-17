/** Local Marina workspace. It never stores keys or makes external requests. */
export const MAX_REQUESTS=10;
export const MAX_CHARACTERS=MAX_REQUESTS*1000;
export const MAX_ASSET_BYTES=100*1024*1024;
export const BATCH_ROOT="starlight-marina-v1";
const clean=(value,max=120)=>String(value??"").replace(/[\p{Cc}\p{Cf}]/gu," ").trim().slice(0,max);
const voiceIdOk=id=>/^[A-Za-z0-9_-]{1,128}$/.test(id);
const uuid=()=>globalThis.crypto.randomUUID();
const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
const chars=s=>[...s].length;

export function makeSeriesDraft(input,voices){
 const title=clean(input.title)||"Untitled series";
 const defaultVoiceId=String(input.defaultVoiceId||"");
 const allIds=new Set(voices.map(v=>v.id).filter(voiceIdOk));
 if(!allIds.has(defaultVoiceId))throw Error("Choose a voice from your connected workspace.");
 const names=new Map();
 for(const v of voices)if(allIds.has(v.id)){
  const k=clean(v.name).toLowerCase();
  if(k)names.set(k,names.has(k)&&names.get(k)!==v.id?null:v.id);
 }
 const cast={};
 for(const line of String(input.cast??"").split(/\r?\n/).filter(s=>s.trim())){
  const idx=line.indexOf("=");
  if(idx<1)throw Error("Use one cast alias per line: Character = workspace voice name.");
  const name=clean(line.slice(0,idx),80),target=clean(line.slice(idx+1));
  const id=allIds.has(target)?target:names.get(target.toLowerCase());
  if(!name||!id||Object.hasOwn(cast,name.toLowerCase()))throw Error("Each cast alias must be unique and point to one available voice.");
  Object.defineProperty(cast,name.toLowerCase(),{value:id,enumerable:true});
 }
 const script=String(input.script??"");
 if(!script.trim())throw Error("Add at least one chapter or episode.");
 if(script.length>24000)throw Error("A local batch supports up to 10,000 spoken characters and 10 requests.");
 const pieces=[];
 let chapter={title:"Chapter 1",parts:[]}, voice=defaultVoiceId, buffer=[];
 const flush=()=>{
  const points=[...buffer.join("\n").trim()];buffer=[];
  while(points.length){
   let cut=Math.min(1000,points.length);
   if(points.length>cut){
    for(let i=cut-1;i>=700;i--)if(/\s/.test(points[i])){cut=i+1;break;}
   }
   const text=points.splice(0,cut).join("").trim();
   if(text)chapter.parts.push({voiceId:voice,text});
  }
 };
 const closeChapter=()=>{
  flush();
  if(chapter.parts.length)pieces.push(chapter);
 };
 for(const line of script.split(/\r?\n/)){
  const heading=line.match(/^\s*(?:\[(?:chapter|episode):\s*([^\]]+)\]|#{1,3}\s+(.+))\s*$/i);
  if(heading){
   closeChapter();chapter={title:clean(heading[1]||heading[2])||"Untitled chapter",parts:[]};
   voice=defaultVoiceId;continue;
  }
  const tag=line.match(/^\s*\[([^\]]+)\]\s*(.*)$/);
  if(tag){
   if(/^\s*(song|audio):/i.test(tag[1]))throw Error("Batch chapters generate dialogue only. Add music or effects after generation and include the stems in the ZIP.");
   flush();const raw=tag[1].replace(/^voice:\s*/i,"").trim(),choice=raw.split("|")[0].trim(),k=clean(raw,80).toLowerCase();
   voice=allIds.has(choice)?choice:Object.hasOwn(cast,k)?cast[k]:names.get(k);
   if(!voice)throw Error("A script tag names an unknown or ambiguous voice. Check the cast or use an exact workspace voice ID.");
   if(tag[2].trim())buffer.push(tag[2]);continue;
  }
  buffer.push(line);
 }
 closeChapter();
 const requests=pieces.reduce((n,c)=>n+c.parts.length,0);
 const characters=pieces.reduce((n,c)=>n+c.parts.reduce((c,p)=>c+chars(p.text),0),0);
 if(!requests)throw Error("No dialogue was found.");
 if(requests>MAX_REQUESTS||characters>MAX_CHARACTERS)throw Error("Split this into smaller batches of up to 10 requests and 10,000 spoken characters.");
 return {title,defaultVoiceId,script,castSource:String(input.cast??"").slice(0,3000),chapters:pieces,requests,characters};
}

export function newBatch(draft,{maxRequests,maxCharacters}){
 if(!int(maxRequests,1,MAX_REQUESTS)||!int(maxCharacters,1,MAX_CHARACTERS))throw Error("Set a valid request and spoken-character budget.");
 if(draft.requests>maxRequests||draft.characters>maxCharacters)throw Error("This script exceeds the selected budget. Raise it or split the script before starting.");
 const start=Date.now();
 return {id:uuid(),start,updated:start,title:draft.title,
  budget:{requests:maxRequests,characters:maxCharacters},spent:{requests:0,characters:0},
  jobs:draft.chapters.flatMap((c,chapter)=>c.parts.map((p,segment)=>({chapter,segment,title:c.title,voiceId:p.voiceId,text:p.text,state:"queued"})))};
}

export function recoverBatch(batch){
 let changed=false;
 for(const j of batch.jobs)if(j.state==="sending"){j.state="uncertain";changed=true;}
 return changed;
}
export function approveUncertainRetry(batch){
 const j=batch.jobs.find(x=>x.state==="uncertain");
 if(!j)return false;
 if(batch.spent.requests>=batch.budget.requests||batch.spent.characters+chars(j.text)>batch.budget.characters)
  throw Error("Retry would exceed this batch’s original budget. Export completed chapters and create a separate batch if needed.");
 j.state="queued";delete j.requestId;batch.updated=Date.now();return true;
}
export async function runBatch(batch,{save,generate,status,alive=()=>true,paused=()=>false,onChange=()=>{}}){
 if(recoverBatch(batch))await save(batch);
 if(batch.jobs.some(j=>j.state==="uncertain"))return "uncertain";
 while(alive()&&!paused()){
  const job=batch.jobs.find(j=>j.state==="queued");
  if(!job)return "complete";
  if(batch.spent.requests>=batch.budget.requests||batch.spent.characters+chars(job.text)>batch.budget.characters)return "budget";
  const q=await status();
  if(!int(q?.attemptsRemaining,1,10000))return "connector-limit";
  if(!alive()||paused())break;
  // Persist a counted attempt before any call. A crash or response loss requires explicit review; never auto-retry.
  job.state="sending";job.requestId=uuid();batch.spent.requests++;batch.spent.characters+=chars(job.text);batch.updated=Date.now();
  await save(batch);onChange(batch);
  if(!alive()||paused()){
   job.state="queued";delete job.requestId;batch.spent.requests--;batch.spent.characters-=chars(job.text);batch.updated=Date.now();
   await save(batch);break;
  }
  let audio;
  try{
   audio=await generate({voiceId:job.voiceId,script:job.text,requestId:job.requestId});
   if(!(audio instanceof Blob)||!audio.size||audio.size>15*1024*1024||!/^audio\/(mpeg|mp3|wav|x-wav)$/i.test(audio.type))throw Error("Invalid audio.");
  }catch{
   job.state="uncertain";batch.updated=Date.now();await save(batch);onChange(batch);return "uncertain";
  }
  job.audio=audio;job.state="done";batch.updated=Date.now();
  // If quota/storage fails here, the disk's prior checkpoint still says sending and cannot be silently retried.
  await save(batch);onChange(batch);
 }
 return "paused";
}

export function projectRecord(draft,credits,now=Date.now()){
 return {schema:1,type:"starlight-project",savedAt:now,title:clean(draft.title)||"Untitled series",
  script:String(draft.script??"").slice(0,24000),cast:String(draft.castSource??draft.cast??"").slice(0,3000),
  defaultVoiceId:voiceIdOk(String(draft.defaultVoiceId??""))?draft.defaultVoiceId:"",
  credits:String(credits??"").slice(0,5000)};
}
export function importProject(value){
 if(value?.schema!==1||value.type!=="starlight-project"||typeof value.title!=="string"||
    typeof value.script!=="string"||value.script.length>24000||typeof value.cast!=="string"||value.cast.length>3000||
    typeof value.credits!=="string"||value.credits.length>5000||
    (value.defaultVoiceId!==""&&!voiceIdOk(String(value.defaultVoiceId??""))))throw Error("Choose a valid Starlight project JSON file.");
 return projectRecord(value,value.credits,int(value.savedAt,0,Number.MAX_SAFE_INTEGER)?value.savedAt:Date.now());
}
export function reviewRecord(title,note,reviewer="",chapter=""){
 const result={schema:1,type:"starlight-review",title:clean(title)||"Untitled series",reviewer:clean(reviewer),chapter:clean(chapter),note:String(note??"").trim().slice(0,5000)};
 if(!result.note)throw Error("Add a review note first.");
 return result;
}
export function importReview(value){
 if(value?.schema!==1||value.type!=="starlight-review"||typeof value.note!=="string"||value.note.length>5000||typeof value.title!=="string")throw Error("Choose a valid Starlight review JSON file.");
 return reviewRecord(value.title,value.note,value.reviewer,value.chapter);
}

// IndexedDB is partitioned by site UID at the key level. Never export DB identifiers or checkpoint/attempt state.
export async function openMarinaStorage(uid){
 if(typeof uid!=="string"||!uid||uid.length>128||!globalThis.indexedDB)throw Error("Private storage is unavailable.");
 const db=await new Promise((resolve,reject)=>{
  const req=indexedDB.open(BATCH_ROOT,1);
  req.onupgradeneeded=()=>req.result.createObjectStore("workspace");
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Close another Starlight tab and retry."));
  req.onsuccess=()=>resolve(req.result);
 });
 const access=(key,value)=>new Promise((resolve,reject)=>{
  const write=value!==undefined,tx=db.transaction("workspace",write?"readwrite":"readonly"),store=tx.objectStore("workspace");
  const req=write?store.put(value,[uid,key]):store.get([uid,key]);
  tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error??Error("Could not save your local workspace."));
  tx.onerror=()=>reject(tx.error??Error("Could not access your local workspace."));
 });
 return {get:key=>access(key),put:(key,value)=>access(key,value),close:()=>db.close()};
}

const safeName=s=>clean(s,80).normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"")||"untitled";
const data=s=>new TextEncoder().encode(s);
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i;
});
async function crc32(blob){
 let value=0xffffffff;
 for await(const bytes of blob.stream())for(const n of bytes)value=(value>>>8)^crcTable[(value^n)&255];
 return (value^0xffffffff)>>>0;
}
export async function makeMarinaZip(entries){
 if(!Array.isArray(entries)||!entries.length||entries.length>80)throw Error("Select up to 80 project files.");
 const chunks=[],central=[],names=new Set();
 let offset=0,bodySize=0,centralSize=0;
 for(const [name,blob] of entries){
  if(typeof name!=="string"||name.length>160||!/^[-a-zA-Z0-9_./]+$/.test(name)||name.split("/").some(p=>!p||p==="."||p==="..")||
     names.has(name)||!(blob instanceof Blob))throw Error("Invalid ZIP entry.");
  names.add(name);bodySize+=blob.size;
  if(bodySize>MAX_ASSET_BYTES)throw Error("A local package can hold up to 100 MB; split larger exports.");
  const n=data(name),crc=await crc32(blob);
  const a=new Uint8Array(30),v=new DataView(a.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(12,33,true);
  v.setUint32(14,crc,true);v.setUint32(18,blob.size,true);v.setUint32(22,blob.size,true);v.setUint16(26,n.length,true);
  chunks.push(a,n,blob);
  const b=new Uint8Array(46),z=new DataView(b.buffer);
  z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(8,0x0800,true);z.setUint16(14,33,true);
  z.setUint32(16,crc,true);z.setUint32(20,blob.size,true);z.setUint32(24,blob.size,true);z.setUint16(28,n.length,true);z.setUint32(42,offset,true);
  central.push(b,n);centralSize+=b.length+n.length;offset+=a.length+n.length+blob.size;
 }
 const end=new Uint8Array(22),ev=new DataView(end.buffer);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);
 ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
 return new Blob([...chunks,...central,end],{type:"application/zip"});
}
const jsonBlob=v=>new Blob([JSON.stringify(v,null,2)],{type:"application/json"});
const assetExt=new Set(["mp3","wav","ogg","m4a","aac","flac","mp4","webm","mov","srt","vtt","txt","json"]);
export const marinaJsonBlob=jsonBlob;
export const marinaSafeName=safeName;
export function seriesEntries(project,{batch,assets=[],variants=[],reviews=[]}={}){
 const entries=[["project.json",jsonBlob(importProject(project))],["credits.txt",new Blob([project.credits],{type:"text/plain"})]];
 const manifest={title:project.title,chapters:[],assets:[],variants:[],notes:"Generated previews and manually selected assets are packaged as separate tracks."};
 for(const j of batch?.jobs??[]){
  const chapter=String(j.chapter+1).padStart(2,"0");
  const name="dialogue/"+chapter+"-"+safeName(j.title)+"/"+String(j.segment+1).padStart(2,"0");
  let path=null;
  if(j.state==="done"&&j.audio instanceof Blob){
   path=name+(/wav/i.test(j.audio.type)?".wav":".mp3");entries.push([path,j.audio]);
  }
  manifest.chapters.push({chapter:j.chapter+1,title:j.title,section:j.segment+1,path,ready:!!path});
 }
 for(const [i,item] of assets.entries()){
  const ext=String(item.blob?.name??"").split(".").pop().toLowerCase();
  if(!assetExt.has(ext)||!(item.blob instanceof Blob)||!["music","effects","video","captions","other"].includes(item.kind))throw Error("Pick a supported sound, video, or caption file.");
  const path=item.kind+"/"+String(i+1).padStart(2,"0")+"-"+safeName(item.blob.name.slice(0,-ext.length-1))+"."+ext;
  entries.push([path,item.blob]);manifest.assets.push({kind:item.kind,path});
 }
 for(const [i,d] of variants.entries()){
  const ext=d.blob.type==="video/mp4"?"mp4":/wav/.test(d.blob.type)?"wav":"mp3";
  const path="dubbed/"+safeName(d.language)+"-"+(i+1)+"."+ext;
  entries.push([path,d.blob]);manifest.variants.push({language:d.language,path});
 }
 if(reviews.length)entries.push(["private-review-notes.json",jsonBlob(reviews.map(importReview))]);
 entries.push(["manifest.json",jsonBlob(manifest)]);
 return entries;
}
