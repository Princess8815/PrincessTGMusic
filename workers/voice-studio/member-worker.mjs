import {balance,creativeIdentity,requireCreativeLedgerMode,recordPurchasedCredits,reserve,settle,fail,UUID} from "../ai/creative-access.mjs";
import {creditsForUsd,meetsTier} from "../../script/membership-tiers.mjs";
import {memberByokCapability,handleMemberByok} from "./member-byok.mjs";
import {handleMemberMusic} from "./member-music.mjs";

export const VOICE_CAPS=Object.freeze({bubbles:0,flowey:1,aqualily:5,marina:10});
const FIXTURE_VOICES=[{id:"demo-warm",name:"Warm (test)"},{id:"demo-clear",name:"Clear (test)"},{id:"demo-neutral",name:"Neutral (test)"}];
const MODEL="eleven_flash_v2_5", MAX=1000;
const validVoice=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
const json=(o,status=200)=>Response.json(o,{status});
const configuredCap=(value,max)=>Number.isSafeInteger(Number(value))&&Number(value)>0&&Number(value)<=max?Number(value):0;
function options(env,account){
 const smoke=env.MEMBER_VOICE_MODE==="owner_smoke";
 if(!smoke)return {smoke:false,voices:FIXTURE_VOICES,rate:0.08,caps:{daily:100,monthly:500}};
 if(!account.previewOwner)fail("The real-audio smoke test is owner-only",403);
 let voices;
 try{voices=JSON.parse(env.MEMBER_VOICE_APPROVED_VOICES_JSON);}catch{}
 const rate=Number(env.MEMBER_VOICE_USD_PER_1000),daily=configuredCap(env.MEMBER_VOICE_SMOKE_DAILY,500),monthly=configuredCap(env.MEMBER_VOICE_SMOKE_MONTHLY,1500);
 if(!env.MEMBER_VOICE_ELEVENLABS_KEY||!Array.isArray(voices)||!voices.length||voices.length>20||!voices.every(v=>validVoice(v.id)&&typeof v.name==="string"&&v.name.length>0&&v.name.length<=60)||!Number.isFinite(rate)||rate<=0||!daily||monthly<daily)fail("Owner smoke test configuration is incomplete",503);
 return {smoke:true,voices,rate,caps:{daily,monthly}};
}
async function payload(req,max=10000){
 const reader=req.body?.getReader();
 if(!reader)fail("JSON body required");
 const decoder=new TextDecoder();let all="",size=0;
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();fail("Request too large",413);}all+=decoder.decode(value,{stream:true});}
 try{const v=JSON.parse(all+decoder.decode());if(v&&typeof v==="object"&&!Array.isArray(v))return v;}catch{}
 fail("Invalid JSON");
}
export function voiceQuote(data,settings){
 const script=typeof data.script==="string"?data.script.trim():"";
 if(!script||script.length>(settings.smoke?200:MAX))fail("Script is empty or too long");
 if(!settings.voices.some(x=>x.id===data.voiceId))fail("Choose an approved voice");
 return {script,voiceId:data.voiceId,credits:creditsForUsd([...script].length*settings.rate/1000)};
}
function fixtureWav(voiceId){
 const n=9600,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
 const str=(off,s)=>[...s].forEach((c,i)=>v.setUint8(off+i,c.charCodeAt(0)));
 str(0,"RIFF");v.setUint32(4,36+n*2,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*2,true);
 const freq=voiceId==="demo-warm"?261.6:voiceId==="demo-clear"?392:329.6;
 for(let i=0;i<n;i++){const t=i/16000;v.setInt16(44+2*i,3600*Math.sin(2*Math.PI*freq*t)*Math.sin(Math.PI*i/n)**2,true);}
 return buf;
}
async function saved(db,session,method,data,settings){
 await db.prepare("CREATE TABLE IF NOT EXISTS member_voice_presets (uid TEXT NOT NULL, id TEXT NOT NULL, name TEXT NOT NULL, voice_id TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(uid,id))").run();
 if(method==="GET"){
  const rows=await db.prepare("SELECT id,name,voice_id FROM member_voice_presets WHERE uid=? ORDER BY created,id").bind(session.uid).all();
  return json({voices:(rows.results??[]).map((v,i)=>({...v,active:i<session.voiceLimit&&settings.voices.some(x=>x.id===v.voice_id)}))});
 }
 const id=data.id;
 if(!UUID.test(id||""))fail("Invalid preset ID");
 if(data.remove===true){
  await db.prepare("DELETE FROM member_voice_presets WHERE uid=? AND id=?").bind(session.uid,id).run();
  return json({ok:true});
 }
 const name=typeof data.name==="string"?data.name.trim():"";
 if(!name||name.length>48||!settings.voices.some(x=>x.id===data.voiceId))fail("Choose an approved voice and enter a name (48 characters max)");
 const r=await db.prepare("INSERT INTO member_voice_presets(uid,id,name,voice_id,created) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM member_voice_presets WHERE uid=?) < ? ON CONFLICT(uid,id) DO NOTHING").bind(session.uid,id,name,data.voiceId,Date.now(),session.uid,session.voiceLimit).run();
 if(r.meta.changes!==1)fail("Saved-voice limit reached or already saved. Remove a voice first.",409);
 return json({ok:true},201);
}
async function generate(req,env,a,settings,fetchProvider){
 const input=await payload(req),quoted=voiceQuote(input,settings);
 if(input.confirmedCredits!==quoted.credits)fail("Get a new quote before generating",409);
 // Preview wallet only. Reservations are atomic; the same request cannot be billed twice.
 const r=await reserve(env.DB,a,{units:quoted.credits,requestId:input.requestId,kind:"voice",caps:settings.caps});
 let bytes,type;
 if(!settings.smoke){bytes=fixtureWav(quoted.voiceId);type="audio/wav";}
 else{
  let upstream;
  try{upstream=await fetchProvider("https://api.elevenlabs.io/v1/text-to-speech/"+encodeURIComponent(quoted.voiceId)+"?output_format=mp3_44100_128",{
   method:"POST",redirect:"error",signal:AbortSignal.timeout(20000),headers:{"xi-api-key":env.MEMBER_VOICE_ELEVENLABS_KEY,"Content-Type":"application/json"},body:JSON.stringify({text:quoted.script,model_id:MODEL})
  });}catch{await settle(env.DB,r,quoted.credits,"needs_review");fail("Audio delivery unconfirmed. Do not retry before checking usage.",502);}
  if(!upstream.ok){
   const rejected=[400,401,403,404,422,429].includes(upstream.status);
   await settle(env.DB,r,rejected?0:quoted.credits,rejected?"released":"needs_review");
   fail(rejected?"ElevenLabs rejected this test; the test credits were released.":"Audio delivery unconfirmed. Do not retry before checking usage.",502);
  }
  try{bytes=await upstream.arrayBuffer();if(!bytes.byteLength||bytes.byteLength>2e6||!upstream.headers.get("Content-Type")?.startsWith("audio/"))throw Error();}
  catch{await settle(env.DB,r,quoted.credits,"needs_review");fail("Audio delivery unconfirmed. Do not retry before checking usage.",502);}
  type="audio/mpeg";
 }
 await settle(env.DB,r,quoted.credits);
 return new Response(bytes,{headers:{"Content-Type":type,"X-Creative-Credits":String(quoted.credits),"X-Voice-Billing":settings.smoke?"owner-elevenlabs-smoke":"sandbox-creative-credits"}});
}
export function makeMemberWorker({identify=creativeIdentity,fetchProvider=fetch}={}){
 return {async fetch(req,env){
  const origin=req.headers.get("Origin");
  if(!origin||origin!==env.MEMBER_VOICE_PREVIEW_ORIGIN||!/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.princesstgcreations\.pages\.dev$/.test(origin))return json({error:"Preview origin required"},403);
  const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Expose-Headers":"X-Creative-Credits, X-Voice-Billing","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
  let response;
  try{
   if(env.MEMBER_VOICE_PREVIEW!=="yes"||env.CREATIVE_MODE!=="test"||!["fixture","owner_smoke"].includes(env.MEMBER_VOICE_MODE))fail("Private preview disabled",404);
   if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
   const account=await identify(req,env);
   const invites=(env.MEMBER_VOICE_PREVIEW_UIDS||"").split(",").map(x=>x.trim()).filter(Boolean);
   if(!account.staff||!(invites.includes(account.uid)||(invites.length===0&&account.previewOwner===true)))fail("Invite-only preview",403);
   // With no invite list the active site owner alone can rehearse a personal account.
   const byokEnv=account.previewOwner&&invites.length===0&&!env.VOICE_STUDIO_BYOK_PREVIEW_UIDS?{...env,VOICE_STUDIO_BYOK_PREVIEW_UIDS:account.uid}:env;
   await requireCreativeLedgerMode(env.DB,"test");
   const path=new URL(req.url).pathname,method=req.method;
   const a={...account,owner:false,status:"active",voiceLimit:VOICE_CAPS[account.tier]??0};
   if(path==="/member/status"&&method==="GET"){
    response=json({tier:a.tier,voiceLimit:a.voiceLimit,byok:memberByokCapability(req,byokEnv,a),music:meetsTier(a.tier,"aqualily")&&env.MEMBER_MUSIC_PREVIEW_ENABLED==="1"&&!!env.MEMBER_MUSIC_ASSETS,mode:env.MEMBER_VOICE_MODE});
   }else{
    if(!a.voiceLimit)fail("Requires Flowey membership",403);
    if(path.startsWith("/member/byok/"))response=await handleMemberByok(req,byokEnv,a);
    else if(path==="/member-music"||path.startsWith("/member-music/"))response=await handleMemberMusic(req,env,{tier:a.tier,owner:false});
    else {
     const cfg=options(env,a);
     // Once per invited sandbox UID; cannot mint production credits.
     if(path==="/member/catalog"&&method==="GET")await recordPurchasedCredits(env.DB,{receipt:"member-voice-preview-v1:"+a.uid,uid:a.uid,units:250});
     if(path==="/member/catalog"&&method==="GET")response=json({voices:cfg.voices,maxCharacters:cfg.smoke?200:MAX,balance:(await balance(env.DB,a)).remaining});
     else if(path==="/member/presets"&&["GET","POST"].includes(method))response=await saved(env.DB,a,method,method==="POST"?await payload(req,2048):null,cfg);
     else if(path==="/member/quote"&&method==="POST")response=json({credits:voiceQuote(await payload(req),cfg).credits});
     else if(path==="/member/generate"&&method==="POST")response=await generate(req,env,a,cfg,fetchProvider);
    }
    if(!(response instanceof Response))fail("Not found",404);
   }
  }catch(e){response=json({error:e.status?e.message:"Voice Studio preview unavailable"},e.status||500);}
  const headers=new Headers(response.headers);for(const [k,v] of Object.entries(cors))headers.set(k,v);
  return new Response(response.body,{status:response.status,headers});
 }};
}
export default makeMemberWorker();
