// Higher-tier provider calls for the local connector. Never forward credentials to storage.
import {randomUUID} from "node:crypto";
const MAX_MEDIA=15*1024*1024;
const LANG=/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8}){0,2}$/;
const PROJECT=/^proj_[A-Za-z0-9]{6,80}$/;
const LANGUAGE=/^lang_[A-Za-z0-9]{6,80}$/;
const STATES=new Set(["queued","processing","completed","failed","stale"]);
const FORMATS=new Map([
 ["audio/mpeg","mp3"],["audio/mp3","mp3"],["audio/wav","wav"],["audio/x-wav","wav"],
 ["audio/wave","wav"],["audio/ogg","ogg"],["audio/flac","flac"],["audio/x-flac","flac"],
 ["audio/mp4","m4a"],["audio/aac","aac"],["audio/webm","webm"],["video/mp4","mp4"],["video/webm","webm"]
]);
export const MEMBER_BLOB_LIMIT=MAX_MEDIA;
export function safeDubDownload(value,projectId,languageId){
 try{
  const u=new URL(value);
  if(u.origin!=="https://storage.googleapis.com"||u.username||u.password||u.hash||u.pathname!=="/eleven-dubbing/"+projectId+"/"+languageId+"/output.flac"||!u.searchParams.get("X-Goog-Signature"))return null;
  return u.href;
 }catch{return null;}
}
function safeWords(items){
 if(!Array.isArray(items))return [];
 return items.slice(0,3000).flatMap(w=>((w.type===undefined||w.type==="word")&&typeof w.text==="string"&&w.text.length<=250&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=0&&w.end>=w.start&&w.end<=3600)?[{text:w.text,start:w.start,end:w.end}]:[]);
}
export function wordsFromAlignment(alignment){
 const {characters:a,character_start_times_seconds:s,character_end_times_seconds:e}=alignment??{};
 if(![a,s,e].every(Array.isArray)||a.length!==s.length||s.length!==e.length||a.length>5000)return [];
 let text="",start=0,end=0;
 const words=[];
 const flush=()=>{if(text)words.push({text,start,end});text="";};
 for(let i=0;i<a.length;i++){
  if(typeof a[i]!=="string"||a[i].length>4||!Number.isFinite(s[i])||!Number.isFinite(e[i]))return [];
  if(/^\s+$/.test(a[i])){flush();continue;}
  if(!text)start=s[i];
  text+=a[i];end=e[i];
 }
 flush();return safeWords(words);
}
export function makeMemberProviderTools({call,readBounded,problem,json,providerError,checkConnected,containsKey,fetchDownload=fetch,now=Date.now}){
 const spent={sfx:0,transcribe:0,dub:0},jobs=new Map(),inFlight=new Set();
 async function media(req,lang){
  if(!req.headers.get("Content-Type")?.toLowerCase().startsWith("multipart/form-data;"))return null;
  const data=await req.formData().catch(()=>null);
  if(!data||[...data.keys()].some(k=>k!=="file"&&(!lang||k!=="targetLang"))||data.getAll("file").length!==1)return null;
  const f=data.get("file"),ext=FORMATS.get(f?.type?.toLowerCase());
  const target=lang?data.get("targetLang"):null;
  if(!(f instanceof Blob)||!ext||f.size<8||f.size>MAX_MEDIA||(lang&&(typeof target!=="string"||!LANG.test(target))))return null;
  const form=new FormData();form.set("file",f,"member-media."+ext);
  if(lang){form.set("target_language",target);form.set("reference","Starlight Member Voice Studio");}
  else{form.set("model_id","scribe_v2");form.set("timestamps_granularity","word");}
  return form;
 }
 return async(req,path,tier)=>{
  const m=path.match(/^\/member-local-voice\/(sfx|transcribe|dub)(?:\/([0-9a-f-]{36})(\/audio)?)?$/);
  if(!m)return null;
  const [,tool,id,download]=m;
  if(tool==="dub"?tier!=="marina":!["aqualily","marina"].includes(tier))return problem("This tool isn’t included in your site tier.",403);
  if(!checkConnected())return problem("The connector disconnected.",403);
  const op=id&&jobs.get(id);
  if(id&&(!op||tool!=="dub"||req.method!=="GET"))return problem("Dubbing job not found in this connector session.",404);
  if(!id&&req.method!=="POST")return problem("Method not allowed.",405);
  const action=id?"poll:"+id:tool;
  if(inFlight.has(action))return problem("This tool is already working.",409);
  inFlight.add(action);
  try{
   if(id){
    let state=op.state;
    if(!state||state.until<now()||download&&!state.link){
     const response=await call("/v1/dubbing/project/"+op.project+"/language/"+op.lang);
     if(!response.ok)return providerError(response);
     const d=JSON.parse(await (await readBounded(response,64000)).text());
     if(!STATES.has(d.status))throw Error();
     state=op.state={status:d.status,until:now()+4500,link:d.status==="completed"?safeDubDownload(d.outputs?.lossless_audio,op.project,op.lang):null};
    }
    if(!checkConnected())return problem("The connector disconnected.",403);
    if(!download)return json({status:state.status});
    if(state.status!=="completed")return problem("The dubbing output isn’t ready.",409);
    if(!state.link)return problem("Open your ElevenLabs Dubbing projects to download this result.",502);
    const r=await fetchDownload(state.link,{redirect:"error",signal:AbortSignal.timeout(30000)});
    if(!r.ok)return problem("The dub is available in your ElevenLabs Dubbing projects.",502);
    const f=await readBounded(r,MAX_MEDIA);
    if(Buffer.from(await f.slice(0,4).arrayBuffer()).toString()!=="fLaC")throw Error();
    if(!checkConnected())return problem("The connector disconnected.",403);
    return new Response(f,{headers:{"Content-Type":"audio/flac","Cache-Control":"no-store"}});
   }
   if(spent[tool]>=2)return problem("This local session used both preview attempts for this tool.",429);
   let opts,dest;
   if(tool==="sfx"){
    const input=await req.json().catch(()=>null),text=typeof input?.prompt==="string"?input.prompt.trim():"",duration=input?.seconds;
    if(!text||text.length>500||containsKey(text)||!Number.isFinite(duration)||duration<0.5||duration>22)return problem("Enter a sound description up to 500 characters and a duration from 0.5 to 22 seconds.",400);
    opts={method:"POST",headers:{"Content-Type":"application/json","Accept":"audio/mpeg"},body:JSON.stringify({text,duration_seconds:duration})};
    dest="/v1/sound-generation";
   }else{
    const form=await media(req,tool==="dub");
    if(!form)return problem("Choose a supported local media file up to 15 MB and a language if requested.",400);
    opts={method:"POST",body:form};
    dest=tool==="dub"?"/v1/dubbing/project":"/v1/speech-to-text";
   }
   if(!checkConnected())return problem("The connector disconnected.",403);
   spent[tool]++;
   const r=await call(dest,opts);
   if(!r.ok)return providerError(r);
   if(tool==="sfx"){
    if(r.headers.get("Content-Type")?.split(";")[0]!=="audio/mpeg")throw Error();
    const f=await readBounded(r,2_000_000);
    if(!checkConnected())return problem("The connector disconnected.",403);
    return new Response(f,{headers:{"Content-Type":"audio/mpeg","Cache-Control":"no-store"}});
   }
   const d=JSON.parse(await (await readBounded(r,2_000_000)).text());
   if(!checkConnected())return problem("The connector disconnected.",403);
   if(tool==="transcribe")return json({text:typeof d.text==="string"&&!containsKey(d.text)?d.text.slice(0,45000):"",words:safeWords(d.words).filter(w=>!containsKey(w.text))});
   const lang=d.language_ids?.[0];
   if(!PROJECT.test(d.project_id||"")||!LANGUAGE.test(lang||""))throw Error();
   const job=randomUUID();jobs.set(job,{project:d.project_id,lang});
   return json({job,status:"queued"},202);
  }catch{return problem("Delivery wasn’t confirmed. Check your ElevenLabs workspace before retrying.",502);}
  finally{inFlight.delete(action);}
 };
}
