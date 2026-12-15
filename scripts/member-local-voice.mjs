// Local companion only. The API key is never accepted over HTTP or returned to the browser.
import {randomInt,timingSafeEqual} from "node:crypto";
import {scheduledMembership} from "../script/membership-schedule.mjs";
import {makeMemberProviderTools,wordsFromAlignment} from "./member-provider-tools.mjs";
import {handleMemberMusic} from "../workers/voice-studio/member-music.mjs";
const MEMBER_TIERS=new Set(["flowey","aqualily","marina"]);
const ORIGIN=/^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}$/;
const ID=/^[a-zA-Z0-9_-]{1,80}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX=1000;
const MODELS=new Set(["eleven_flash_v2_5","eleven_turbo_v2_5","eleven_multilingual_v2"]);
const MAX_ATTEMPTS=10;
const subscriptionTiers=new Set(["free","starter","creator","pro","scale","business","enterprise"]);
const subscriptions=new Set(["active","trialing","incomplete","incomplete_expired","past_due","canceled","unpaid","paused"]);
const usageNumber=x=>Number.isSafeInteger(x)&&x>=0?x:null;
const HEADERS={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json=(o,s=200)=>Response.json(o,{status:s,headers:HEADERS});
const problem=(error,s)=>json({error},s);

export async function readMemberTier(token,uid,fetchDocument=fetch){
 const root="https://firestore.googleapis.com/v1/projects/music-and-poetry/databases/(default)/documents/memberships/";
 const r=await fetchDocument(root+encodeURIComponent(uid)+"?mask.fieldPaths=tier&mask.fieldPaths=expiresAt&mask.fieldPaths=creditGrants&mask.fieldPaths=legacyUntil",{
  headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(7000),redirect:"error"
 });
 if(r.status===404)return "bubbles";
 if(!r.ok)throw Error("Membership unavailable");
 const {fields:f={}}=await r.json();
 return scheduledMembership({tier:f.tier?.stringValue,expiresAt:f.expiresAt?.timestampValue,creditGrants:f.creditGrants?.stringValue,legacyUntil:f.legacyUntil?.timestampValue}).tier;
}
async function readBounded(response,max){
 const rd=response.body?.getReader();if(!rd)throw Error();
 let total=0;const chunks=[];
 try{
  for(;;){const {done,value}=await rd.read();if(done)break;
   total+=value.byteLength;if(total>max){void rd.cancel().catch(()=>{});throw Error();}
   chunks.push(value);
  }
 }finally{rd.releaseLock();}
 if(total===0)throw Error();
 return new Blob(chunks);
}
export function makeLocalMemberVoice({
 enabled=process.env.MEMBER_ELEVENLABS_LOCAL==="yes",
 key=process.env.MEMBER_ELEVENLABS_LOCAL_KEY,
 origin=process.env.MEMBER_ELEVENLABS_LOCAL_ORIGIN,
 previewTier=process.env.MEMBER_ELEVENLABS_PREVIEW_TIER,
 pairCode=String(randomInt(10000000,100000000)),
 verifyAccount, memberTier=readMemberTier, fetchProvider=fetch,
 announce=()=>{}, now=Date.now, musicAssets:approvedMusicAssets, ownerPreviewMusicAssets, fetchDownload,
 hostedUid=null,priorRequestIds=[],recordRequest=async()=>{}
}={}){
 const valid=enabled&&(hostedUid?origin==="https://feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev":ORIGIN.test(origin||""))&&/^[a-zA-Z0-9_-]{20,200}$/.test(key||"")&&!/^(sk-|sk_(?:test|live)_)/.test(key||"")&&/^\d{8}$/.test(pairCode);
 if(valid&&!hostedUid)announce(pairCode);
 const pairExpires=now()+15*60000;
 let readingUsage=false;
 let ownerUid=hostedUid,badCodes=0,connected=!!hostedUid,closed=false,voiceIds=new Set(),catalog=[],catalogAt=0,busy=false,attempts=priorRequestIds.length;
 const used=new Set(priorRequestIds);
 const call=(path,options={})=>fetchProvider("https://api.elevenlabs.io"+path,{
  ...options,redirect:"error",signal:AbortSignal.timeout(20000),headers:{"xi-api-key":key,...options.headers}
 });
 function providerError(r){
  void r.body?.cancel().catch(()=>{});
  if(r.status===401||r.status===403)return problem("ElevenLabs declined the key, permissions, or quota. Check your key permissions and workspace quota.",422);
  if(r.status===429)return problem("ElevenLabs rate-limited the request. Check your workspace usage before retrying.",429);
  return problem("ElevenLabs could not complete the request. Check workspace usage before retrying.",502);
 }
 const advanced=makeMemberProviderTools({call,readBounded,problem,json,providerError,checkConnected:()=>connected&&!closed,containsKey:text=>!!key&&text.includes(key),fetchDownload,now});
 return async function handle(req){
  if(!enabled||closed)return problem("Start your local Member Studio connector.",404);
  if(!valid)return problem("The local connector needs your own restricted ElevenLabs key and exact browser origin.",503);
  if(req.headers.get("Origin")!==origin)return problem("Use the same Live Server address that started the connector.",403);
  const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]{1,12000})$/)?.[1];
  if(!token||token.split(".").length!==3)return problem("Sign in with your email-verified PrincessTG site account.",401);
  let account,tier;
  try{
   account=await verifyAccount(token,{skipAge:true});
   if(!account?.uid||account.mode!=="site")return problem("A real, active site account is required.",403);
   if(ownerUid&&account.uid!==ownerUid)return problem("This connector is paired to a different site account.",403);
   tier=account.owner===true&&(previewTier==="bubbles"||MEMBER_TIERS.has(previewTier))?previewTier:await memberTier(token,account.uid);
  }catch(e){return problem("Couldn’t verify the site account or membership.",[401,403,503].includes(e?.status)?e.status:503);}
  const musicAssets=(account.owner===true && ownerPreviewMusicAssets) || approvedMusicAssets;
  const canUseAdvancedTools=MEMBER_TIERS.has(tier),canUsePrincessMusic=tier==="aqualily"||tier==="marina";
  const path=new URL(req.url).pathname,method=req.method;
  if(path==="/member-local-voice/status"&&method==="GET")return json({
   tier:canUseAdvancedTools?tier:"bubbles",canUseAdvancedTools,connected:connected&&account.uid===ownerUid,maxCharacters:MAX,attemptsRemaining:MAX_ATTEMPTS-attempts,canUsePrincessMusic,princessMusicAvailable:canUsePrincessMusic&&!!musicAssets
  });
  if(path==="/member-local-voice/pair"&&method==="POST"){
   if(ownerUid)return problem("Already paired. Use the connected studio or restart the connector.",409);
   if(now()>=pairExpires||badCodes>=5)return problem("Pairing is locked. Restart the local connector for a new code.",429);
   const v=await req.json().catch(()=>null),code=v?.code;
   if(ownerUid)return problem("Already paired.",409);
   if(now()>=pairExpires||badCodes>=5)return problem("Pairing is locked. Restart the local connector for a new code.",429);
   if(typeof code!=="string"||!/^\d{8}$/.test(code)||Object.keys(v).length!==1||!timingSafeEqual(Buffer.from(code),Buffer.from(pairCode))){
    badCodes++;return problem("That is not the code shown in your local terminal.",403);
   }
   ownerUid=account.uid;connected=true;return json({connected:true});
  }
  if(!connected||account.uid!==ownerUid)return problem("Pair the connector to your account before using it.",403);
  if(path==="/member-local-voice/disconnect"&&method==="POST"){
   connected=false;closed=true;key=undefined;voiceIds.clear();catalog=[];return json({connected:false});
  }
  if(path==="/member-local-voice/music"||path.startsWith("/member-local-voice/music/")){
   const u=new URL(req.url);u.pathname=path.replace("/member-local-voice/music","/member-music");
   return handleMemberMusic(new Request(u,{method}),{MEMBER_MUSIC_PREVIEW_ENABLED:musicAssets?"1":"0",MEMBER_MUSIC_ASSETS:musicAssets},{tier,owner:false});
  }
  if(path==="/member-local-voice/usage"&&method==="GET"){
   if(readingUsage)return problem("Usage is already refreshing.",409);
   readingUsage=true;
   try{
    const r=await call("/v1/user/subscription");
    if([401,403,422].includes(r.status)){
     void r.body?.cancel().catch(()=>{});
     return problem("Usage is unavailable for this key. Check the key’s User/Subscription read permission in ElevenLabs. Generation can still work.",422);
    }
    if(!r.ok)return providerError(r);
    const data=JSON.parse(await (await readBounded(r,64000)).text());
    if(!connected||closed)return problem("The connector disconnected.",403);
    return json({
     plan:subscriptionTiers.has(data.tier)?data.tier:null,
     status:subscriptions.has(data.status)?data.status:null,
     used:usageNumber(data.character_count),
     included:usageNumber(data.character_limit),
     resetUnix:usageNumber(data.next_character_count_reset_unix)
    });
   }catch{return problem("Couldn’t load usage from your ElevenLabs workspace.",502);}
   finally{readingUsage=false;}
  }
  if(path==="/member-local-voice/voices"&&method==="GET"){
   if(catalogAt&&now()-catalogAt<30000)return json({voices:catalog});
   if(busy)return problem("Wait for the current ElevenLabs request to finish.",409);
   busy=true;
   try{
    const rows=new Map();let pageToken;
    for(let i=0;i<5;i++){
     const q=new URLSearchParams({page_size:"100"});
     if(pageToken)q.set("next_page_token",pageToken);
     const r=await call("/v2/voices?"+q);if(!r.ok)return providerError(r);
     const v=JSON.parse(await (await readBounded(r,2_000_000)).text());
     if(!Array.isArray(v.voices))throw Error();
     for(const x of v.voices){
      if(!ID.test(x?.voice_id||"")||typeof x.name!=="string"||x.voice_id.includes(key||"")||x.name.includes(key||""))continue;
      rows.set(x.voice_id,{id:x.voice_id,name:x.name.replace(/[\p{Cc}\p{Cf}]/gu,"").trim().slice(0,90)||"Voice"});
     }
     if(v.has_more!==true||typeof v.next_page_token!=="string"||v.next_page_token.length>500||v.next_page_token===pageToken)break;
     pageToken=v.next_page_token;
    }
    if(!connected||closed)return problem("The connector disconnected.",403);
    catalog=[...rows.values()];voiceIds=new Set(rows.keys());catalogAt=now();return json({voices:catalog});
   }catch{return problem("Couldn’t load voices from your ElevenLabs workspace.",502);}
   finally{busy=false;}
  }
  const extras=await advanced(req,path,tier);if(extras)return extras;
  if(path!=="/member-local-voice/generate"||method!=="POST")return problem("Not found.",404);
  const input=await req.json().catch(()=>null);
  const script=typeof input?.script==="string"?input.script.trim():"";
  if(!input||Object.keys(input).some(k=>!["script","voiceId","requestId","modelId","pace","stability","style","timed"].includes(k))||!script||[...script].length>MAX||!voiceIds.has(input.voiceId)||!UUID.test(input.requestId||""))return problem("Choose a voice from your connected workspace and enter up to 1,000 characters.",400);
  const controls=["modelId","pace","stability","style"].some(f=>Object.hasOwn(input,f));
  if(controls&&!canUseAdvancedTools)return problem("Voice controls require Flowey or higher.",403);
  if(Object.hasOwn(input,"timed")&&(input.timed!==true||!canUsePrincessMusic))return problem("Timed speech requires Aqualily or Marina.",403);
  const model=input.modelId??"eleven_flash_v2_5";
  const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  if(!MODELS.has(model)||input.pace!==undefined&&!range(input.pace,.7,1.2)||input.stability!==undefined&&!range(input.stability,0,1)||input.style!==undefined&&!range(input.style,0,1))return problem("Choose a supported voice model and settings.",400);
  if(!connected||closed)return problem("The connector disconnected.",403);
  if(script.includes(key))return problem("Never put your API key in a script.",400);
  if(busy||used.has(input.requestId))return problem("That request is already running or was already sent.",409);
  if(attempts>=MAX_ATTEMPTS)return problem("This session used all ten generation attempts. Disconnect and reconnect to start a new session.",429);
  attempts++;used.add(input.requestId);busy=true;
  try{
   await recordRequest(input.requestId);
   const voice_settings={};
   if(input.pace!==undefined)voice_settings.speed=input.pace;
   if(input.stability!==undefined)voice_settings.stability=input.stability;
   if(input.style!==undefined&&model==="eleven_multilingual_v2")voice_settings.style=input.style;
   const body={text:script,model_id:model,...(Object.keys(voice_settings).length?{voice_settings}:{})};
   const r=await call("/v1/text-to-speech/"+encodeURIComponent(input.voiceId)+(input.timed?"/with-timestamps":"")+"?output_format=mp3_44100_128",{
    method:"POST",headers:{"Content-Type":"application/json","Accept":input.timed?"application/json":"audio/mpeg"},body:JSON.stringify(body)
   });
   if(!r.ok)return providerError(r);
   if(input.timed){
    const d=JSON.parse(await (await readBounded(r,4_000_000)).text());
    if(typeof d.audio_base64!=="string"||!d.audio_base64||!/^[A-Za-z0-9+/]+={0,2}$/.test(d.audio_base64))throw Error();
    if(!connected||closed)return problem("The connector disconnected before delivery.",403);
    return json({audio:d.audio_base64,words:wordsFromAlignment(d.alignment??d.normalized_alignment).filter(w=>!w.text.includes(key))});
   }
   if(r.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase()!=="audio/mpeg")throw Error();
   const audio=await readBounded(r,2_000_000);
   if(!connected||closed)return problem("The connector disconnected before delivery.",403);
   return new Response(audio,{headers:{...HEADERS,"Content-Type":"audio/mpeg","X-Voice-Billing":"member-elevenlabs-workspace"}});
  }catch{return problem("Delivery was not confirmed. Check your ElevenLabs usage before retrying.",502);}
  finally{busy=false;}
 };
}
