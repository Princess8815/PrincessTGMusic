// One-copy catalog: artist-approved entries point to the same verified playback
// object already in Firebase. URLs and tokens are only used inside the connector.
import {readFile,stat} from "node:fs/promises";
import {existsSync} from "node:fs";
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
import {join} from "node:path";
const INDEX="https://firestore.googleapis.com/v1/projects/music-and-poetry/databases/(default)/documents/audioIndex?pageSize=300";
function freshFirebaseLinks(fetchIndex){
 let entries,pending,expires=0;
 return async ()=>{
  if(entries && Date.now()<expires)return entries;
  if(pending)return pending;
  pending=(async()=>{
   const response=await fetchIndex(INDEX,{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error("Catalog unavailable");
   const catalog=await response.json();
   if(catalog.nextPageToken||!Array.isArray(catalog.documents)||catalog.documents.length>300)throw Error("Catalog unavailable");
   const links=new Map(), seen=new Set();
   for(const {fields={}} of catalog.documents){
    const path=fields.path?.stringValue;
    const url=trustedFirebaseTrackUrl(path,fields.url?.stringValue);
    if(typeof path!=="string")continue;
    if(seen.has(path)){links.delete(path);continue;}
    seen.add(path);
    if(url)links.set(path,url);
   }
   entries=links;expires=Date.now()+60000;return links;
  })();
  try{return await pending;}finally{pending=null;}
 };
}
export function firebaseOwnerPreviewMusic(path=process.env.MEMBER_OWNER_PREVIEW_FIREBASE_MANIFEST || (process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA,"PrincessTGWatermarkStudio","verified-firebase-preview.json") : undefined), options={}){
 return path && existsSync(path)?firebaseApprovedMusic(path,{...options,privateOwnerPreview:true}):undefined;
}
export function firebaseApprovedMusic(manifestPath=process.env.MEMBER_APPROVED_FIREBASE_MANIFEST,{fetchPlayback=fetch,fetchIndex=fetch,privateOwnerPreview=false}={}){
 if(!manifestPath)return undefined;
 const getLinks=freshFirebaseLinks(fetchIndex);
 async function readManifest(){
  const info=await stat(manifestPath);
  if(!info.isFile()||info.size>MAX_MANIFEST)throw Error();
  let file=JSON.parse(await readFile(manifestPath,"utf8"));
  if(privateOwnerPreview){
   if(file?.schema!==1 || file.purpose!=="local-owner-watermark-review" || !Array.isArray(file.tracks) || file.tracks.length>300)return [];
   file={schema:1,tracks:file.tracks.map(t=>t && t.verifiedLive===true && t.watermarkVersion==="princesstg-audiowmark-v2" ?
    {...t,ownerApproved:true,rightsCleared:true,watermarkVerified:true,firebaseUrl:undefined} : null)};
  }
  const rows=normalizeMemberMusicManifest(file).filter(t=>t.format==="mp3");
  const links=rows.some(t=>!t.firebaseUrl)?await getLinks():new Map();
  return rows.flatMap(t=>{
   const url=trustedFirebaseTrackUrl(t.firebasePath,t.firebaseUrl || links.get(t.firebasePath));
   return url?[{...t,url}]:[];
  });
 }
 return {async get(name){
  try{
   const tracks=await readManifest();
   if(name==="approved-music.json"){
    const safe=tracks.map(({url,firebasePath,firebaseUrl,verifiedLive,...t})=>t);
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
