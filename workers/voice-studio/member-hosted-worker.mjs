import {verifyFirebaseIdentity} from "../cd-store/rewards.js";
import {makeLocalMemberVoice,readMemberTier} from "../../scripts/member-local-voice.mjs";

const ORIGIN="https://feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev";
const PROJECT="music-and-poetry";
const PREFIX="/member-local-voice/";
const TTL=8*60*60*1000;
const MAX_BYTES=16_000_000;
const KEY=/^[a-zA-Z0-9_-]{20,200}$/;
const TIERS=new Set(["bubbles","flowey","aqualily","marina"]);
const enc=new TextEncoder(),dec=new TextDecoder();
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json=(data,status=200)=>Response.json(data,{status,headers});
const problem=(error,status)=>json({error},status);
const inputKey=x=>typeof x==="string"&&KEY.test(x)&&!(/^(sk-|sk_(?:test|live)_)/.test(x));
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Vary":"Origin",...headers};
const withCors=r=>new Response(r.body,{status:r.status,headers:{...Object.fromEntries(r.headers),...cors}});
const unavailable=()=>problem("The private hosted Voice Studio is not enabled.",503);
const routePattern=/^(?:status|connect|disconnect|voices|usage|generate|music(?:\/[\w-]{1,120})?|sfx|transcribe|dub(?:\/[0-9a-f-]{36}(?:\/audio)?)?)$/;

async function bounded(req,limit){
 const rd=req.body?.getReader();
 if(!rd)return new Uint8Array();
 const parts=[];let length=0;
 try{for(;;){const {done,value}=await rd.read();if(done)break;
  length+=value.byteLength;if(length>limit){void rd.cancel().catch(()=>{});throw 413;}parts.push(value);
 }}finally{rd.releaseLock();}
 const bytes=new Uint8Array(length);let at=0;
 for(const part of parts){bytes.set(part,at);at+=part.byteLength;}return bytes;
}
async function realAccount(token){
 const contact=await verifyFirebaseIdentity(PROJECT,token,true,true);
 const u=new URL("https://firestore.googleapis.com/v1/projects/"+PROJECT+"/databases/(default)/documents/users/"+encodeURIComponent(contact.uid));
 for(const field of ["role","status"])u.searchParams.append("mask.fieldPaths",field);
 const r=await fetch(u,{headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(8000),redirect:"error"});
 if(r.status===403||r.status===404)throw 403;
 if(!r.ok)throw 503;
 const {fields}=await r.json(),role=fields?.role?.stringValue;
 if(fields?.status?.stringValue!=="active"||!["user","owner","admin"].includes(role))throw 403;
 return {...contact,owner:role==="owner"};
}
function keyBytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
const cipherKey=env=>crypto.subtle.importKey("raw",keyBytes(env.MEMBER_VOICE_SESSION_WRAP_KEY),"AES-GCM",false,["encrypt","decrypt"]);
async function permit(a,allowed){
 if(a.owner===true)return true;
 const digest=await crypto.subtle.digest("SHA-256",enc.encode((a.email||"").trim().toLowerCase()));
 const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
 return allowed.split(",").some(h=>h.trim()===hash);
}
export function makeHostedMemberWorker({identify=realAccount,tierFor=readMemberTier}={}){
 return {async fetch(req,env){
  const path=new URL(req.url).pathname;
  if(!path.startsWith(PREFIX)||!routePattern.test(path.slice(PREFIX.length)))return problem("Not found.",404);
  if(req.headers.get("Origin")!==ORIGIN)return problem("Private preview origin required.",403);
  if(env.MEMBER_VOICE_HOSTED_PREVIEW!=="yes"||!env.MEMBER_VOICE_SESSIONS||!env.MEMBER_VOICE_SESSION_WRAP_KEY)return withCors(unavailable());
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(!["GET","POST"].includes(req.method))return withCors(problem("Method not allowed.",405));
  const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]{1,12000})$/)?.[1];
  if(!token)return withCors(problem("Sign in with a verified PrincessTG account.",401));
  try{
   const a=await identify(token);
   if(!/^[^\/]{1,128}$/.test(a?.uid||"")||!await permit(a,env.MEMBER_VOICE_TEST_EMAIL_SHA256||""))return withCors(problem("This account isn't on the private test list.",403));
   const tier=await tierFor(token,a.uid);
   const type=req.headers.get("Content-Type")||"";
   if(req.method==="POST"&&!/^(application\/json|multipart\/form-data)(?:;|$)/i.test(type))return withCors(problem("Unsupported request.",415));
   const body=req.method==="POST"?await bounded(req,path===PREFIX+"connect"?400:type.startsWith("multipart/")?MAX_BYTES:16000):undefined;
   const stub=env.MEMBER_VOICE_SESSIONS.get(env.MEMBER_VOICE_SESSIONS.idFromName(a.uid));
   const internal=new Request("https://member-session.invalid"+path,{method:req.method,headers:{Origin:ORIGIN,"X-Internal-Member-Uid":a.uid,"X-Internal-Member-Tier":TIERS.has(tier)?tier:"bubbles","Content-Type":type},body});
   return withCors(await stub.fetch(internal));
  }catch(e){const code=Number(e?.status||e);return withCors(code===413?problem("Request too large.",413):[401,403].includes(code)?problem("Sign in again with an active test account.",code):problem("The hosted preview is temporarily unavailable.",503));}
 }};
}

export class MemberVoiceSession {
 constructor(state,env){this.state=state;this.env=env;this.busy=false;this.current=null;this.primed=false;}
 async alarm(){this.current=null;this.primed=false;await this.state.storage.deleteAll();}
 async fetch(req){
  const id=req.headers.get("X-Internal-Member-Uid");
  const tier=req.headers.get("X-Internal-Member-Tier");
  if(!id||!TIERS.has(tier)||req.headers.get("Origin")!==ORIGIN)return problem("Private session required.",403);
  const path=new URL(req.url).pathname.slice(PREFIX.length);
  if(this.busy)return problem("Wait for your current studio request to finish.",409);
  this.busy=true;
  try{
   let saved=await this.state.storage.get("connection");
   if(saved&&saved.expires<=Date.now()){await this.alarm();saved=null;}
   const aad=enc.encode("ptg-member-voice/1:"+id);
   if(path==="connect"&&req.method==="POST"){
    if(saved)return problem("Disconnect the existing workspace before connecting another.",409);
    const v=await req.json().catch(()=>null);
    if(!v||Object.keys(v).length!==1||!inputKey(v.key))return problem("Enter a restricted ElevenLabs API key.",400);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},await cipherKey(this.env),enc.encode(v.key));
    saved={cipher,iv,expires:Date.now()+TTL};
    await this.state.storage.setAlarm(saved.expires);
    await this.state.storage.put("connection",saved);
    this.current=null;this.primed=false;return json({connected:true});
   }
   if(path==="disconnect"&&req.method==="POST"){await this.alarm();await this.state.storage.deleteAlarm();return json({connected:false});}
   if(!saved)return path==="status"&&req.method==="GET"?json({tier,connected:false,maxCharacters:1000}):problem("Connect your own ElevenLabs workspace first.",403);
   if(!this.current){
    const key=dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:saved.iv,additionalData:aad},await cipherKey(this.env),saved.cipher));
    const prior=await this.state.storage.get("attempts")||[];
    this.current=makeLocalMemberVoice({enabled:true,key,origin:ORIGIN,hostedUid:id,priorRequestIds:prior,
     recordRequest:async requestId=>{prior.push(requestId);await this.state.storage.put("attempts",prior);},
     verifyAccount:async()=>({uid:id,mode:"site"}),memberTier:async()=>this.tier});
   }
   this.tier=tier;
   // Internal transport only. The public Worker checks the signed Firebase token and allowlist on every request.
   const internalHeaders=new Headers(req.headers);
   internalHeaders.set("Authorization","Bearer hosted.internal.session");
   if(path==="generate"&&!this.primed){
    const catalog=await this.current(new Request("https://member-session.invalid"+PREFIX+"voices",{headers:internalHeaders}));
    if(!catalog.ok)return catalog;
    void catalog.body?.cancel().catch(()=>{});this.primed=true;
   }
   const result=await this.current(new Request(req,{headers:internalHeaders}));
   if(path==="voices"&&result.ok)this.primed=true;
   return result;
  }catch{return problem("The hosted preview could not complete this request.",503);}
  finally{this.busy=false;}
 }
}
export default makeHostedMemberWorker();
