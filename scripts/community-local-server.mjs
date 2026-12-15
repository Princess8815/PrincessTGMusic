import http from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {randomUUID,createHash} from "node:crypto";
import {createChat} from "../workers/site-chat/worker.mjs";
import {createFriendsWorker} from "../workers/social-preview/friends.mjs";
import {makeMemberWorker} from "../workers/voice-studio/member-worker.mjs";

// The actual preview Workers with ephemeral SQLite and synthetic accounts.
// Bound to loopback only; no production tokens, provider calls, or billing.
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
export function makeCommunityLocal(){
 const sessions=new Map(),chatDB=memory("site-chat/schema.sql"),friendsDB=memory("social-preview/friends.sql"),voiceDB=memory("ai/creative-wallet-test.sql");
 const identity=req=>{
  const a=sessions.get(req.headers.get("Authorization")?.replace(/^Bearer /,""));
  if(!a)throw Object.assign(Error("Open the Local Community preview to start a test session."),{status:401});
  return a;
 };
 const chat=createChat({authenticate:async req=>{
  try{const a=identity(req);return {actor:createHash("sha256").update(a.uid).digest("hex").slice(0,40),staff:a.moderator};}catch{return null;}
 }});
 const friends=createFriendsWorker({identify:async req=>identity(req)});
 const voice=makeMemberWorker({identify:async req=>identity(req),fetchProvider:()=>{throw Error("Provider calls are disabled in the local preview.");}});
 const roster=Object.keys(roles).map(role=>"ptg-local-"+role).join(",");
 const server=http.createServer(async(req,res)=>{
  const port=server.address().port,origin=req.headers.origin;
  if(req.headers.host!=="127.0.0.1:"+port||!allowedOrigin.test(origin||"")){
   res.writeHead(403,{"Content-Type":"text/plain","Cache-Control":"no-store"});res.end("Loopback browser origin required.");return;
  }
  const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Expose-Headers":"X-Creative-Credits, X-Voice-Billing","Cache-Control":"no-store","Vary":"Origin","X-Content-Type-Options":"nosniff"};
  const send=(status,data)=>{res.writeHead(status,{...cors,"Content-Type":"application/json"});res.end(JSON.stringify(data));};
  try{
   if(req.method==="OPTIONS"){res.writeHead(204,cors);res.end();return;}
   if(!["GET","POST"].includes(req.method)){send(405,{error:"Method not allowed."});return;}
   const url=new URL(req.url,ORIGIN);
   let data,size=0;
   if(req.method==="POST"){
    const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>16000){send(413,{error:"Request too large."});return;}chunks.push(chunk);}data=Buffer.concat(chunks);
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
    result=await chat.fetch(localReq,{CHAT_PREVIEW_ENABLED:"yes",CHAT_PREVIEW_ORIGIN:ORIGIN,CHAT_DB:chatDB});
   }else if(url.pathname==="/friends"){
    result=await friends.fetch(localReq,{SOCIAL_PREVIEW_ENABLED:"yes",SOCIAL_PREVIEW_ORIGIN:ORIGIN,SOCIAL_PREVIEW_UIDS:roster,DB:friendsDB});
   }else if(/^\/(?:member|member-music)(?:\/|$)/.test(url.pathname)){
    result=await voice.fetch(localReq,{DB:voiceDB,MEMBER_VOICE_PREVIEW_ORIGIN:ORIGIN,MEMBER_VOICE_PREVIEW:"yes",MEMBER_VOICE_MODE:"fixture",CREATIVE_MODE:"test",MEMBER_VOICE_PREVIEW_UIDS:roster,VOICE_STUDIO_BYOK_PREVIEW_ORIGIN:ORIGIN,VOICE_STUDIO_BYOK_MODE:"fixture",VOICE_STUDIO_BYOK_PREVIEW_UIDS:roster});
   }else{send(404,{error:"Unknown local preview request."});return;}
   const forwarding={...cors};
   for(const key of ["Content-Type","X-Creative-Credits","X-Voice-Billing"])if(result.headers.has(key))forwarding[key]=result.headers.get(key);
   res.writeHead(result.status,forwarding);res.end(Buffer.from(await result.arrayBuffer()));
  }catch(err){if(!res.headersSent)send(err instanceof SyntaxError?400:500,{error:"Local test service could not complete the request."});else res.end();}
 });
 server.on("close",()=>[chatDB,friendsDB,voiceDB].forEach(db=>db.close()));
 return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 makeCommunityLocal().listen(8787,"127.0.0.1",()=>console.log("Community test service running on 127.0.0.1:8787. Keep VS Code Live Server open; no real accounts or billing."));
}
