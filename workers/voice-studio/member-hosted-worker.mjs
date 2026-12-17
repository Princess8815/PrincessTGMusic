import {verifyFirebaseIdentity} from "../cd-store/rewards.js";
import {makeLocalMemberVoice,readMemberTier} from "../../scripts/member-local-voice.mjs";

const ORIGIN="https://feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev";
const LIVE_ORIGINS=new Set(["https://princesstg-creations.com","https://www.princesstg-creations.com"]);
const isSiteOrigin=origin=>origin===ORIGIN||/^http:\/\/(?:127\.0\.0\.1|localhost):550[0-9]$/.test(origin||"");
const PROJECT="music-and-poetry";
const outbound=(url,init)=>fetch(url,init);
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
const cors=origin=>({"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Vary":"Origin",...headers});
const unavailable=()=>problem("Voice Studio is temporarily unavailable.",503);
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
 let contact;try{contact=await verifyFirebaseIdentity(PROJECT,token,true,true);}catch(e){if(e?.status===503)throw {status:503,step:"Firebase token verification"};throw e;}
 const u=new URL("https://firestore.googleapis.com/v1/projects/"+PROJECT+"/databases/(default)/documents/users/"+encodeURIComponent(contact.uid));
 for(const field of ["role","status"])u.searchParams.append("mask.fieldPaths",field);
 let r;try{r=await fetch(u.href,{headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(8000),redirect:"error"});}catch(e){const reason=e?.name==="TypeError"?"request":e?.name==="TimeoutError"?"timeout":"network";throw {status:503,step:"site profile ("+reason+")"};}
 if(r.status===403||r.status===404)throw 403;
 if(!r.ok)throw {status:503,step:"profile HTTP "+r.status};
 const {fields}=await r.json(),role=fields?.role?.stringValue;
 if(fields?.status?.stringValue!=="active"||!["user","owner","admin"].includes(role))throw 403;
 return {...contact,owner:role==="owner"};
}
function keyBytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
const cipherKey=env=>crypto.subtle.importKey("raw",keyBytes(env.MEMBER_VOICE_SESSION_WRAP_KEY),"AES-GCM",false,["encrypt","decrypt"]);
async function fingerprint(value){
 const digest=await crypto.subtle.digest("SHA-256",enc.encode(value));
 return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
}
async function permit(a,allowed){
 if(a.owner===true)return true;
 const hash=await fingerprint((a.email||"").trim().toLowerCase());
 return allowed.split(",").some(h=>h.trim()===hash);
}
const ownerWorkspaces=env=>(env.MEMBER_VOICE_OWNER_WORKSPACE_SHA256||"").split(",").map(h=>h.trim()).filter(h=>/^[0-9a-f]{64}$/.test(h));
async function providerWorkspaceHash(key,provider){
 const r=await provider("https://api.elevenlabs.io/v1/user",{headers:{"xi-api-key":key},redirect:"error",signal:AbortSignal.timeout(8000)});
 if(!r.ok){void r.body?.cancel().catch(()=>{});return null;}
 const data=JSON.parse(dec.decode(await bounded(r,128000)));
 const id=data?.workspace_id;
 return typeof id==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(id)?fingerprint(id):null;
}
export function makeHostedMemberWorker({identify=realAccount,tierFor=(token,uid)=>readMemberTier(token,uid,outbound)}={}){
 return {async fetch(req,env){
  const path=new URL(req.url).pathname;
  if(!path.startsWith(PREFIX)||!routePattern.test(path.slice(PREFIX.length)))return problem("Not found.",404);
  const origin=req.headers.get("Origin");
  const live=env.MEMBER_VOICE_AUDIENCE==="members";
  if(!(live?LIVE_ORIGINS.has(origin):isSiteOrigin(origin)))return problem("Open Voice Studio on PrincessTG Creations.",403);
  const corsHeaders=cors(origin);
  const withCors=r=>new Response(r.body,{status:r.status,headers:{...Object.fromEntries(r.headers),...corsHeaders}});
  if((live?env.MEMBER_VOICE_ENABLED:env.MEMBER_VOICE_HOSTED_PREVIEW)!=="yes"||!env.MEMBER_VOICE_SESSIONS||!env.MEMBER_VOICE_SESSION_WRAP_KEY||(live&&(!ownerWorkspaces(env).length||!env.MEMBER_VOICE_RATE_LIMIT||!env.MEMBER_VOICE_CONNECT_LIMIT)))return withCors(unavailable());
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:corsHeaders});
  if(!["GET","POST"].includes(req.method))return withCors(problem("Method not allowed.",405));
  const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]{1,12000})$/)?.[1];
  if(!token)return withCors(problem("Sign in with a verified PrincessTG account.",401));
  let stage="sign-in";
  try{
   if(live&&!(await env.MEMBER_VOICE_RATE_LIMIT.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"})).success)return withCors(problem("Too many studio requests. Try again in a minute.",429));
   const a=await identify(token);
   if(!/^[^\/]{1,128}$/.test(a?.uid||"")||(!live&&!await permit(a,env.MEMBER_VOICE_TEST_EMAIL_SHA256||"")))return withCors(problem("This account isn't on the private test list.",403));
   if(live&&path===PREFIX+"connect"&&!(await env.MEMBER_VOICE_CONNECT_LIMIT.limit({key:a.uid})).success)return withCors(problem("Too many connection attempts. Try again in a minute.",429));
   stage="membership";
   const tier=await tierFor(token,a.uid);
   const type=req.headers.get("Content-Type")||"";
   if(req.method==="POST"&&!/^(application\/json|multipart\/form-data)(?:;|$)/i.test(type))return withCors(problem("Unsupported request.",415));
   const body=req.method==="POST"?await bounded(req,path===PREFIX+"connect"?400:type.startsWith("multipart/")?MAX_BYTES:16000):undefined;
   stage="connection";
   const stub=env.MEMBER_VOICE_SESSIONS.get(env.MEMBER_VOICE_SESSIONS.idFromName(a.uid));
   const internal=new Request("https://member-session.invalid"+path,{method:req.method,headers:{Origin:ORIGIN,"X-Internal-Member-Uid":a.uid,"X-Internal-Member-Tier":TIERS.has(tier)?tier:"bubbles","Content-Type":type},body});
   return withCors(await stub.fetch(internal));
  }catch(e){const code=Number(e?.status||e);return withCors(code===413?problem("Request too large.",413):[401,403].includes(code)?problem("Sign in again with an active, email-verified PrincessTG account.",code):problem("Voice Studio couldn’t verify your "+(e?.step||stage)+". Please try again.",503));}
 }};
}

export class MemberVoiceSession {
 constructor(state,env,{provider=outbound}={}){this.state=state;this.env=env;this.provider=provider;this.busy=false;this.current=null;this.primed=false;}
 async alarm(){this.current=null;this.primed=false;await this.state.storage.deleteAll();}
 async fetch(req){
  const id=req.headers.get("X-Internal-Member-Uid");
  const tier=req.headers.get("X-Internal-Member-Tier");
  if(!id||!TIERS.has(tier)||req.headers.get("Origin")!==ORIGIN)return problem("Member session required.",403);
  const path=new URL(req.url).pathname.slice(PREFIX.length);
  if(this.busy)return problem("Wait for your current studio request to finish.",409);
  this.busy=true;
  try{
   let saved=await this.state.storage.get("connection");
   const blocked=ownerWorkspaces(this.env);
   if(saved&&(saved.expires<=Date.now()||!/^[0-9a-f]{64}$/.test(saved.workspaceHash||"")||blocked.includes(saved.workspaceHash)||!blocked.length)){
    await this.alarm();await this.state.storage.deleteAlarm();saved=null;
   }
   const aad=enc.encode("ptg-member-voice/2:"+id);
   if(path==="connect"&&req.method==="POST"){
    if(saved)return problem("Disconnect the existing workspace before connecting another.",409);
    const v=await req.json().catch(()=>null);
    if(!v||Object.keys(v).length!==1||!inputKey(v.key))return problem("Enter a restricted ElevenLabs API key.",400);
    if(!blocked.length)return problem("ElevenLabs connections are not available right now.",503);
    let workspaceHash;try{workspaceHash=await providerWorkspaceHash(v.key,this.provider);}catch{workspaceHash=null;}
    if(!workspaceHash)return problem("We couldn’t verify that this key belongs to your ElevenLabs workspace. Enable User (read) for the key and try again.",422);
    if(blocked.includes(workspaceHash))return problem("This key belongs to the PrincessTG owner workspace. Use a key from a separate ElevenLabs workspace.",403);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},await cipherKey(this.env),enc.encode(v.key));
    saved={cipher,iv,workspaceHash,expires:Date.now()+TTL};
    await this.state.storage.setAlarm(saved.expires);
    await this.state.storage.put("connection",saved);
    this.current=null;this.primed=false;return json({connected:true});
   }
   if(path==="disconnect"&&req.method==="POST"){await this.alarm();await this.state.storage.deleteAlarm();return json({connected:false});}
   if(!saved)return path==="status"&&req.method==="GET"?json({tier,connected:false,maxCharacters:1000}):problem("Connect your own ElevenLabs workspace first.",403);
   if(!this.current){
    const key=dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:saved.iv,additionalData:aad},await cipherKey(this.env),saved.cipher));
    const prior=await this.state.storage.get("attempts")||[];
    this.current=makeLocalMemberVoice({enabled:true,key,origin:ORIGIN,hostedUid:id,priorRequestIds:prior,fetchProvider:this.provider,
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
  }catch{return problem("Voice Studio could not complete this request.",503);}
  finally{this.busy=false;}
 }
}
export default makeHostedMemberWorker();
