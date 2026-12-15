// One-copy catalog: artist-approved entries point to the same verified playback
// object already in Firebase. URLs and tokens are only used inside the connector.
import {readFile,stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {normalizeMemberMusicManifest} from "../workers/voice-studio/member-music.mjs";
const ROOT="/v0/b/music-and-poetry.firebasestorage.app/o/";
const MAX=24*1024*1024, MAX_MANIFEST=1024*1024;
export function trustedFirebaseTrackUrl(path,value){
 if(typeof path!=="string"||path.length>350||!/^audio\/[^/\\\p{Cc}]+\.mp3$/iu.test(path)||path.includes(".."))return null;
 try{
  const u=new URL(value);
  if(u.origin!=="https://firebasestorage.googleapis.com"||u.username||u.password||u.hash||!u.pathname.startsWith(ROOT)||decodeURIComponent(u.pathname.slice(ROOT.length))!==path||u.searchParams.getAll("alt").length!==1||u.searchParams.get("alt")!=="media")return null;
  if([...u.searchParams.keys()].some(k=>!["alt","token"].includes(k))||u.searchParams.getAll("token").length>1)return null;
  const token=u.searchParams.get("token");
  if(token&&!/^[a-z0-9_-]{8,128}$/i.test(token))return null;
  return u.href;
 }catch{return null;}
}
export function firebaseApprovedMusic(manifestPath=process.env.MEMBER_APPROVED_FIREBASE_MANIFEST,{fetchPlayback=fetch}={}){
 if(!manifestPath)return undefined;
 async function readManifest(){
  const info=await stat(manifestPath);
  if(!info.isFile()||info.size>MAX_MANIFEST)throw Error();
  const file=JSON.parse(await readFile(manifestPath,"utf8"));
  return normalizeMemberMusicManifest(file).flatMap(t=>{
   const url=trustedFirebaseTrackUrl(t.firebasePath,t.firebaseUrl);
   return t.format==="mp3"&&url?[{...t,url}]:[];
  });
 }
 return {async get(name){
  try{
   const tracks=await readManifest();
   if(name==="approved-music.json"){
    const safe=tracks.map(({url,firebasePath,firebaseUrl,...t})=>t);
    const manifest={schema:1,tracks:safe};
    return {size:Buffer.byteLength(JSON.stringify(manifest)),json:async()=>manifest};
   }
   const t=tracks.find(row=>row.objectKey===name);
   if(!t)return null;
   const r=await fetchPlayback(t.url,{redirect:"error",signal:AbortSignal.timeout(25000),cache:"no-store"});
   const len=Number(r.headers.get("Content-Length"));
   if(!r.ok||!r.body||len>MAX||r.headers.get("Content-Type")?.split(";")[0]!=="audio/mpeg"){await r.body?.cancel().catch(()=>{});return null;}
   const rd=r.body.getReader(),chunks=[],hash=createHash("sha256");let size=0;
   try{
    for(;;){
     const {done,value}=await rd.read();if(done)break;
     size+=value.byteLength;
     if(size>MAX){await rd.cancel();return null;}
     hash.update(value);chunks.push(value);
    }
   }finally{rd.releaseLock();}
   if(!size||hash.digest("hex")!==t.sha256)return null;
   return {size,body:new Blob(chunks),customMetadata:{sha256:t.sha256,watermarkVersion:t.watermarkVersion}};
  }catch{return null;}
 }};
}
