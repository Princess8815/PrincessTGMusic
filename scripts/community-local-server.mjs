import {firebaseApprovedMusic, firebaseOwnerPreviewMusic} from "./member-firebase-music.mjs";
import {makeAdminWatermark,MAX_WATERMARK_INPUT} from "./admin-watermark-local.mjs";
import {MEMBER_BLOB_LIMIT} from "./member-provider-tools.mjs";
import {localApprovedMusic} from "./member-local-music.mjs";
import {makeLocalMemberVoice} from "./member-local-voice.mjs";
import {makeElevenLabsRehearsal} from "./elevenlabs-local-rehearsal.mjs";
import http from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {randomUUID,randomBytes,createHmac,createHash} from "node:crypto";
import {verifyFirebaseIdentity} from "../workers/cd-store/rewards.js";
import {verifiedAdultForChat} from "../workers/site-chat/chat-safety.mjs";
import {createChat} from "../workers/site-chat/worker.mjs";
import {createFriendsWorker} from "../workers/social-preview/friends.mjs";
import {makeMemberWorker} from "../workers/voice-studio/member-worker.mjs";

// Local chat verifies the user's existing site identity, but writes only to a
// loopback, in-memory preview. Demo chat, Friends and voice fixtures are separate.
const ORIGIN="https://local-fixture.princesstgcreations.pages.dev";
const allowedOrigin=/^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):[0-9]{1,5}$/;
const roles={aqualily:"aqualily",flowey:"flowey",marina:"marina",bubbles:"bubbles",moderator:"marina"};
const dbFile=name=>readFileSync(new URL("../workers/"+name,import.meta.url),"utf8");
function memory(schema){
 const db=new DatabaseSync(":memory:");db.exec(dbFile(schema));
 function prepare(query,values=[]){
  const st=db.prepare(query);
  return {bind:(...args)=>prepare(query,args),first:async()=>st.get(...values),
   all:async()=>({results:st.all(...values)}),run:async()=>({meta:st.run(...values)}),
   localRun:()=>({meta:st.run(...values)})};
 }
 return {prepare,batch:async list=>{
  db.exec("BEGIN");try{const out=list.map(q=>q.localRun());db.exec("COMMIT");return out;}
  catch(err){db.exec("ROLLBACK");throw err;}
 },close:()=>db.close()};
}
const accountError=(message,status)=>Object.assign(new Error(message),{status});
const PROJECT="music-and-poetry";
async function verifySiteChatAccount(token,{skipAge=false}={}){
 let mode;
 try{
  const [head,body,signature]=token.split("."),header=JSON.parse(Buffer.from(head,"base64url").toString("utf8")),claims=JSON.parse(Buffer.from(body,"base64url").toString("utf8"));
  if(header.alg==="none"&&!signature&&claims.aud==="demo-princesstg"&&claims.iss==="https://securetoken.google.com/demo-princesstg")mode="emulator";
 }catch{}
 if(mode==="emulator"){
  // The Auth emulator alone can vouch for these unsigned local identities.
  // Never pass emulator accounts to the real-account database or grant staff.
  let profile;
  try{
   const r=await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:lookup?key=demo-princesstg",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(4000),redirect:"error"});
   if(r.ok)profile=(await r.json()).users?.[0];
  }catch{throw accountError("The local Firebase Auth emulator is not reachable.",503);}
  if(!profile?.localId||profile.disabled)throw accountError("Sign in again to the local Firebase Auth emulator.",401);
  return {uid:profile.localId,name:profile.displayName,staff:false,mode:"emulator"};
 }
 const uid=await verifyFirebaseIdentity(PROJECT,token,true);
 const profile=new URL("https://firestore.googleapis.com/v1/projects/"+PROJECT+"/databases/(default)/documents/users/"+encodeURIComponent(uid));
 for(const field of ["role","status","displayName"])profile.searchParams.append("mask.fieldPaths",field);
 let response;
 try{response=await fetch(profile,{headers:{Authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(8000)});}
 catch{throw accountError("Could not check your site account. Try again.",503);}
 if(response.status===403||response.status===404)throw accountError("An active site account is required.",403);
 if(!response.ok)throw accountError("Could not check your site account. Try again.",503);
 const {fields}=await response.json(),role=fields?.role?.stringValue;
 if(fields?.status?.stringValue!=="active"||!["user","admin","owner"].includes(role))throw accountError("An active site account is required.",403);
 // Claims are read only after the signature, project and email verification.
 const claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"));
 return {uid,name:fields.displayName?.stringValue||claims.name,staff:role==="owner"||role==="admin",owner:role==="owner",mode:"site",adult:!skipAge&&await verifiedAdultForChat(PROJECT,uid,token)};
}
const safeName=value=>{
 if(typeof value!=="string")return null;
 const clean=value.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu,"").trim();
 return clean&&!clean.includes("@")?Array.from(clean).slice(0,40).join(""):null;
};
export function makeCommunityLocal({
 verifyAccount=verifySiteChatAccount,screenMessage,elevenLabsOptions,memberVoiceOptions,adminWatermarkOptions,
 moderationEnabled=process.env.CHAT_OPENAI_MODERATION==="yes",
 moderationKey=process.env.OPENAI_API_KEY
}={}){
 const sessionKey=randomBytes(32),accountCache=new Map(),names=new Map(),streams=new Map();
 const sessions=new Map(),chatDB=memory("site-chat/schema.sql"),realChatDB=memory("site-chat/schema.sql"),emulatorChatDB=memory("site-chat/schema.sql"),friendsDB=memory("social-preview/friends.sql"),voiceDB=memory("ai/creative-wallet-test.sql");
 const identity=req=>{
  const a=sessions.get(req.headers.get("Authorization")?.replace(/^Bearer /,""));
  if(!a)throw Object.assign(Error("Open the Local Community preview to start a test session."),{status:401});
  return a;
 };
 const demoActor=a=>({actor:createHash("sha256").update(a.uid).digest("hex").slice(0,40),staff:a.moderator});
 async function chatIdentity(req){
  const token=req.headers.get("Authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if(!token)throw accountError("Sign in to your site account to chat.",401);
  if(sessions.has(token))return {...demoActor(sessions.get(token)),mode:"demo"};
  if(token.length>12000||token.split(".").length!==3)throw accountError("Sign in again to use chat.",401);
  const key=createHash("sha256").update(token).digest("hex"),now=Date.now();
  let cached=accountCache.get(key);
  if(!cached||cached.until<=now){
   if(accountCache.size>=150)accountCache.delete(accountCache.keys().next().value);
   const promise=Promise.resolve().then(()=>verifyAccount(token)).then(a=>{
    if(!a?.uid)throw accountError("Sign in again to use chat.",401);
    const mode=a.mode==="emulator"?"emulator":"site",actor=createHmac("sha256",sessionKey).update(mode+":"+a.uid).digest("hex").slice(0,40);
    const name=safeName(a.name);if(name)names.set(actor,name);
    return {actor,staff:a.staff===true&&mode==="site",adult:a.adult===true&&mode==="site",mode};
   });
   let until=now+30000;
   try{
    const {exp}=JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString("utf8"));
    if(Number.isFinite(exp))until=Math.min(until,exp*1000);
   }catch{}
   cached={until,promise};accountCache.set(key,cached);
   promise.catch(()=>{if(accountCache.get(key)===cached)accountCache.delete(key);});
  }
  try{return await cached.promise;}
  catch(e){
   const status=[401,403,503].includes(e.status)?e.status:503;
   const message=status===401?"Sign in again to use chat.":status===403?"An active, email-verified site account is required.":"Site sign-in couldn’t be checked. Try again.";
   throw accountError(message,status);
  }
 }
 const chat=createChat({authenticate:chatIdentity,displayName:actor=>names.get(actor),screenMessage});
 function broadcast(room){
  for(const response of streams.get(room)??[]){
   if(response.destroyed||response.writableLength>16384)response.destroy();
   else response.write("event: change\ndata: 1\n\n");
  }
 }
 function subscribe(res,cors,room){
  const clients=streams.get(room)??new Set();
  if(clients.size>=48)return false;
  streams.set(room,clients);clients.add(res);
  res.writeHead(200,{...cors,"Content-Type":"text/event-stream","X-Accel-Buffering":"no"});
  res.write("event: ready\ndata: 1\n\n");
  const keepalive=setInterval(()=>res.write(": heartbeat\n\n"),15000);
  const expiry=setTimeout(()=>res.end(),55000);
  res.on("close",()=>{clients.delete(res);if(!clients.size)streams.delete(room);clearInterval(keepalive);clearTimeout(expiry);});
  return true;
 }
 const elevenLabs=makeElevenLabsRehearsal({...elevenLabsOptions,verifyAccount});
 const adminWatermark=makeAdminWatermark({...adminWatermarkOptions,verifyAccount});
 const memberLocalVoice=makeLocalMemberVoice({musicAssets:firebaseApprovedMusic()??localApprovedMusic(),ownerPreviewMusicAssets:firebaseOwnerPreviewMusic(),announce:code=>console.log("Member Voice Studio pairing code: "+code),...memberVoiceOptions,verifyAccount});
 const friends=createFriendsWorker({identify:async req=>identity(req)});
 const voice=makeMemberWorker({identify:async req=>identity(req),fetchProvider:()=>{throw Error("Provider calls are disabled in the local preview.");}});
 const roster=Object.keys(roles).map(role=>"ptg-local-"+role).join(",");
 const server=http.createServer(async(req,res)=>{
  const port=server.address().port,origin=req.headers.origin;
  if(req.headers.host!=="127.0.0.1:"+port||!allowedOrigin.test(origin||"")){
   res.writeHead(403,{"Content-Type":"text/plain","Cache-Control":"no-store"});res.end("Loopback browser origin required.");return;
  }
  const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Expose-Headers":"X-Creative-Credits, X-Voice-Billing, X-Watermark-Version, X-Watermark-SHA256","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
  const send=(status,data)=>{res.writeHead(status,{...cors,"Content-Type":"application/json"});res.end(JSON.stringify(data));};
  try{
   if(req.method==="OPTIONS"){res.writeHead(204,cors);res.end();return;}
   if(!["GET","POST"].includes(req.method)){send(405,{error:"Method not allowed."});return;}
   const url=new URL(req.url,ORIGIN);
   let data,size=0;
   if(req.method==="POST"){
    const media=/^\/member-local-voice\/(?:transcribe|dub)$/.test(url.pathname);
    const watermark=url.pathname==="/admin-local-watermark";
    if((media||watermark)&&!/^Bearer [^\s]{1,12000}$/.test(req.headers.authorization??"")){send(401,{error:"Sign in with your site account before using this tool."});return;}
    const limit=watermark?MAX_WATERMARK_INPUT:media?MEMBER_BLOB_LIMIT+65536:16000;
    const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>limit){send(413,{error:"Request too large."});return;}chunks.push(chunk);}data=Buffer.concat(chunks);
   }
   if(url.pathname==="/session"&&req.method==="POST"){
    const {role}=JSON.parse(String(data)||"{}");
    if(!Object.hasOwn(roles,role)){send(400,{error:"Choose a listed test account."});return;}
    if(sessions.size>=300)sessions.delete(sessions.keys().next().value);
    const token=randomUUID(),uid="ptg-local-"+role;
    sessions.set(token,{uid,tier:roles[role],staff:true,moderator:role==="moderator",status:"active",role:role==="moderator"?"admin":"user",email:role+"@example.invalid"});
    send(200,{token,uid});return;
   }
   const headers={Origin:ORIGIN};for(const key of ["authorization","content-type"])if(req.headers[key])headers[key]=req.headers[key];
   const localReq=new Request(ORIGIN+url.pathname+url.search,{method:req.method,headers,body:data});
   let result;
   if(/^\/(?:chat|rpg-chat)(?:\/|$)/.test(url.pathname)){
    const session=await chatIdentity(localReq);
    const room=session.mode+":"+url.pathname.split("/")[1];
    if(/^\/(?:chat|rpg-chat)\/events$/.test(url.pathname)&&req.method==="GET"){
     if(!subscribe(res,cors,room))send(503,{error:"Too many live chat connections."});
     return;
    }
    result=await chat.fetch(localReq,{CHAT_PREVIEW_ENABLED:"yes",CHAT_PREVIEW_ORIGIN:ORIGIN,CHAT_OPENAI_MODERATION:session.mode==="site"&&moderationEnabled?"yes":undefined,OPENAI_API_KEY:session.mode==="site"&&moderationEnabled?moderationKey:undefined,CHAT_DB:session.mode==="site"?realChatDB:session.mode==="emulator"?emulatorChatDB:chatDB});
    if(req.method==="POST"&&result.ok){
     broadcast(room);
     if(/\/(?:rules|block|moderation)$/.test(url.pathname)){
      broadcast(session.mode+":"+(room.endsWith(":rpg-chat")?"chat":"rpg-chat"));
     }
    }
   }else if(url.pathname==="/admin-local-watermark"){
    result=await adminWatermark(new Request(ORIGIN+url.pathname,{method:req.method,headers:{...headers,Origin:origin},body:data}));
   }else if(url.pathname.startsWith("/member-local-voice/")){
    result=await memberLocalVoice(new Request(ORIGIN+url.pathname,{method:req.method,headers:{...headers,Origin:origin},body:data}));
   }else if(url.pathname.startsWith("/elevenlabs-rehearsal/")){
    const rehearsalReq=new Request(ORIGIN+url.pathname,{method:req.method,headers:{...headers,Origin:origin},body:data});
    result=await elevenLabs(rehearsalReq);
   }else if(url.pathname==="/friends"){
    result=await friends.fetch(localReq,{SOCIAL_PREVIEW_ENABLED:"yes",SOCIAL_PREVIEW_ORIGIN:ORIGIN,SOCIAL_PREVIEW_UIDS:roster,DB:friendsDB});
   }else if(/^\/(?:member|member-music)(?:\/|$)/.test(url.pathname)){
    result=await voice.fetch(localReq,{DB:voiceDB,MEMBER_VOICE_PREVIEW_ORIGIN:ORIGIN,MEMBER_VOICE_PREVIEW:"yes",MEMBER_VOICE_MODE:"fixture",CREATIVE_MODE:"test",MEMBER_VOICE_PREVIEW_UIDS:roster,VOICE_STUDIO_BYOK_PREVIEW_ORIGIN:ORIGIN,VOICE_STUDIO_BYOK_MODE:"fixture",VOICE_STUDIO_BYOK_PREVIEW_UIDS:roster});
   }else{send(404,{error:"Unknown local preview request."});return;}
   const forwarding={...cors};
   for(const key of ["Content-Type","X-Creative-Credits","X-Voice-Billing","X-Watermark-Version","X-Watermark-SHA256"])if(result.headers.has(key))forwarding[key]=result.headers.get(key);
   res.writeHead(result.status,forwarding);res.end(Buffer.from(await result.arrayBuffer()));
  }catch(err){if(!res.headersSent)send(err instanceof SyntaxError?400:[401,403,503].includes(err.status)?err.status:500,{error:err.status?err.message:"Local test service could not complete the request."});else res.end();}
 });
 server.on("close",()=>[chatDB,realChatDB,emulatorChatDB,friendsDB,voiceDB].forEach(db=>db.close()));
 return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const enabled=process.env.CHAT_OPENAI_MODERATION==="yes";
 if(enabled&&!process.env.OPENAI_API_KEY?.trim()){
  console.error("Chat screening needs OPENAI_API_KEY in this terminal. See workers/site-chat/MODERATION.md.");
  process.exitCode=1;
 }else makeCommunityLocal().listen(8787,"127.0.0.1",()=>console.log("Community test service running on 127.0.0.1:8787. Keep VS Code Live Server open; chat uses your signed-in site account. OpenAI chat screening: "+(enabled?"on.":"off.")));

}
