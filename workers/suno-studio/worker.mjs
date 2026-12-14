import {verifyFirebaseIdentity} from "../cd-store/rewards.js";
import {MAX_AUDIO, MAX_DRAFT, count, lyricLines} from "../../script/suno-studio-core.mjs";
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const json=(value,status=200)=>Response.json(value,{status});

export async function owner(req,env,upstream=fetch) {
 const token=req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
 if(!token)fail(401,"Sign in to PrincessTG Creations.");
 let uid;
 try {uid=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,token,true);}
 catch(e){fail(e.status===503?503:401,"Use your verified owner account to sign in.");}
 const profile=await upstream("https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents/users/"+encodeURIComponent(uid),{
  headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(8000)
 });
 if(!profile.ok)fail(profile.status>=500?503:403,"Could not verify owner access.");
 const fields=(await profile.json()).fields;
 if(fields?.role?.stringValue!=="owner" || (fields.status&&fields.status.stringValue!=="active"))fail(403,"Owner access required.");
 return uid;
}

export function createWorker({authorize=owner,upstream=fetch}={}) {
 return {async fetch(req,env){
  const origin=req.headers.get("Origin");
  const allowed=(env.ALLOWED_ORIGINS||"").split(",").map(s=>s.trim()).includes(origin);
  const cors={"Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff",...(allowed?{
   "Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type",
   "Access-Control-Allow-Methods":"GET, POST, OPTIONS"
  }:{})};
  const send=r=>new Response(r.body,{status:r.status,headers:{...Object.fromEntries(r.headers),...cors}});
  try{
   if(origin&&!allowed)fail(403,"Origin denied.");
   if(req.method==="OPTIONS")return send(new Response(null,{status:204}));
   const path=new URL(req.url).pathname;
   if(!((req.method==="GET"&&path==="/access")||(req.method==="POST"&&path==="/align")))fail(404,"Not found.");
   await authorize(req,env,upstream);
   if(path==="/access")return send(json({owner:true,alignmentEnabled:Boolean(env.ELEVENLABS_API_KEY)}));
   if(!env.ELEVENLABS_API_KEY)fail(503,"Automatic timing is not enabled.");
   if(!req.headers.get("Content-Type")?.startsWith("multipart/form-data;"))fail(415,"Select an audio file and lyrics.");
   // Limit buffered multipart bytes before parsing, including when Content-Length is absent.
   const cap=MAX_AUDIO+512*1024;
   if(Number(req.headers.get("Content-Length"))>cap)fail(413,"Audio uploads are limited to 24 MiB.");
   const read=req.body?.getReader();
   if(!read)fail(400,"Missing upload.");
   const chunks=[];let bytes=0;
   for(;;){const {done,value}=await read.read();if(done)break;bytes+=value.byteLength;
    if(bytes>cap){await read.cancel();fail(413,"Audio uploads are limited to 24 MiB.");}chunks.push(value);}
   let data;
   try{data=await new Response(new Blob(chunks),{headers:{"Content-Type":req.headers.get("Content-Type")}}).formData();}
   catch{fail(400,"Invalid multipart upload.");}
   const file=data.get("file"), lyrics=data.get("text");
   if(!file || typeof file==="string" || !file.size || file.size>MAX_AUDIO ||
      !/\.(mp3|wav|m4a|flac|ogg|opus|aac|webm)$/i.test(file.name))fail(400,"Select a supported audio file up to 24 MiB.");
   if(typeof lyrics!=="string"||count(lyrics)>MAX_DRAFT)fail(400,"Enter up to 50,000 lyric characters.");
   const transcript=lyricLines(lyrics).map(line=>line.text).join("\n");
   if(!transcript)fail(400,"Enter the lyrics that are sung in this take.");
   const body=new FormData();
   body.set("file",file,"track."+file.name.split(".").at(-1).toLowerCase());
   body.set("text",transcript);
   const reply=await upstream("https://api.elevenlabs.io/v1/forced-alignment",{
    method:"POST",headers:{"xi-api-key":env.ELEVENLABS_API_KEY},body,redirect:"error",signal:AbortSignal.timeout(110000)
   });
   if(!reply.ok)fail(502,reply.status===429?"ElevenLabs is rate-limiting requests. Try later.":"ElevenLabs could not time this track ("+reply.status+").");
   const {words,loss}=await reply.json();
   if(!Array.isArray(words)||words.length>50000)fail(502,"No usable word timing was returned.");
   return send(json({words:words.map(({text,start,end,loss})=>({text,start,end,loss})),loss}));
  }catch(e){return send(json({error:e.status?e.message:"The studio service could not finish this request."},e.status||502));}
 }};
}
export default createWorker();
