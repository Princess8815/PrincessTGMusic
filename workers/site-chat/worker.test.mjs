import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createChat, mayUseChatPreview } from "./worker.mjs";
export const origin="https://feat-site-global-chat.princesstgcreations.pages.dev";
export function fixture({screenMessage,rpgNames={},rpgProfiles=null}={}){
 const sql=new DatabaseSync(":memory:");
 sql.exec(readFileSync(new URL("./schema.sql",import.meta.url),"utf8"));
 function wrap(q,args=[]){
  const statement=sql.prepare(q);
  return {bind:(...x)=>wrap(q,x),first:async()=>statement.get(...args),all:async()=>({results:statement.all(...args)}),run:async()=>({meta:statement.run(...args)})};
 }
 const env={CHAT_PREVIEW_ENABLED:"yes",CHAT_PREVIEW_ORIGIN:origin,CHAT_DB:{prepare:wrap,batch:async queries=>{
  sql.exec("BEGIN");
  try{const out=[];for(const q of queries)out.push(await q.run());sql.exec("COMMIT");return out;}catch(e){sql.exec("ROLLBACK");throw e;}
 }}};
 let now=Date.now();
 const actors={a:"a".repeat(40),b:"b".repeat(40),staff:"f".repeat(40)};
 const worker=createChat({authenticate:async req=>{
  const user=req.headers.get("Authorization")?.slice(7);
  return actors[user]?{actor:actors[user],staff:user==="staff",adult:user==="staff"||user==="a",rpgName:async()=>rpgNames[user]??null,...(rpgProfiles?{rpgProfile:async()=>rpgProfiles[user]}:{})}:null;
 },clock:()=>now,screenMessage});
 const request=(user,path="/chat",data,whichOrigin=origin)=>worker.fetch(new Request("https://chat.test"+path,{method:data?"POST":"GET",headers:{
  Origin:whichOrigin,...(user?{Authorization:"Bearer "+user}:{}),...(data?{"Content-Type":"application/json"}:{})
 },body:data?JSON.stringify(data):undefined}),env);
 const get=async(user,path)=> (await request(user,path)).json();
 const accept=async user=>request(user,"/chat/rules",{accept:true,version:(await get(user)).rules.version});
 const send=(user,body,id=crypto.randomUUID())=>request(user,"/chat",{id,body});
 const advance=ms=>now+=ms;
 return {sql,env,actors,worker,request,get,accept,send,advance};
}
test("chat required authenticated preview and a matching explicit rules acceptance",async()=>{
 const f=fixture();
 assert.equal((await f.request("a","/chat",null,"https://princesstg-creations.com")).status,404);
 assert.equal((await f.request(null)).status,401);
 assert.equal((await f.send("a","Hello")).status,403);
 assert.equal((await f.request("a","/chat/rules",{version:"obsolete",accept:true})).status,400);
 assert.equal((await f.accept("a")).status,200);
 assert.equal((await f.send("a","Hello")).status,201);
 const chat=await f.get("a");
 f.sql.prepare("UPDATE chat_rules_acceptance SET version=? WHERE actor=?").run("obsolete",f.actors.a);f.advance(2501);assert.equal((await f.send("a","New terms needed")).status,403);assert.equal((await f.get("a")).rules.accepted,false);
 assert.equal(chat.rules.accepted,true);assert.equal(chat.messages[0].actor,f.actors.a);
 assert.equal(chat.messages[0].name,"Member AAAAAAA");assert.equal(chat.messages[0].own,true);
});
test("plain text is retained literally, URLs/emails rejected, rapid posts throttled and retries deduped",async()=>{
 const f=fixture();await f.accept("a");
 assert.equal((await f.send("a","See https://example.test")).status,400);
 assert.equal((await f.send("a","me@example.com")).status,400);
 assert.equal((await f.send("a","x".repeat(251))).status,400);
 const id=crypto.randomUUID();assert.equal((await f.send("a","<img onerror=x>",id)).status,201);
 assert.equal((await f.send("a","<img onerror=x>",id)).status,200);
 assert.equal((await f.send("a","second")).status,429);
 for(let i=0;i<5;i++){f.advance(2550);assert.equal((await f.send("a","message "+i)).status,201);}
 f.advance(2550);assert.equal((await f.send("a","seventh")).status,429);
 assert.equal((await f.get("b")).messages[0].body,"<img onerror=x>");
});
test("block affects only the blocking account and own delete cannot delete another member's post",async()=>{
 const f=fixture();await f.accept("a");const id=crypto.randomUUID();await f.send("a","Visible",id);
 assert.equal((await f.request("b","/chat/block",{target:f.actors.a})).status,200);
 assert.equal((await f.get("b")).messages.length,0);assert.equal((await f.get("staff")).messages.length,1);
 await f.request("b","/chat/block",{target:f.actors.a,remove:true});assert.equal((await f.get("b")).messages.length,1);
 assert.equal((await f.request("b","/chat/delete",{id})).status,404);
 assert.equal((await f.request("a","/chat/delete",{id})).status,200);
 assert.equal(f.sql.prepare("SELECT body FROM chat_messages WHERE id=?").get(id).body,"[deleted]");
});
test("staff-only reports are deduped; mute requires reason and length, bars posting only and expires",async()=>{
 const f=fixture();await Promise.all([f.accept("a"),f.accept("staff")]);const id=crypto.randomUUID();await f.send("a","Reported",id);
 assert.equal((await f.request("a","/chat/report",{id,reason:"harassment"})).status,409);
 assert.equal((await f.request("b","/chat/report",{id,reason:"harassment"})).status,200);
 assert.equal((await f.request("b","/chat/report",{id,reason:"hate"})).status,200);
 assert.equal((await f.request("b","/chat/moderation")).status,403);
 assert.equal((await f.get("staff","/chat/moderation")).reports[0].count,1);
 assert.equal((await f.request("staff","/chat/moderation",{id,action:"hide-mute",durationMinutes:15})).status,400);
 assert.equal((await f.request("staff","/chat/moderation",{id,action:"hide-mute",durationMinutes:15,reason:"Repeated harassment"})).status,200);
 const dm=await f.get("a");assert.equal(dm.mute.reason,"Repeated harassment");assert.equal(dm.mute.expires-dm.mute.started,900000);assert.match(dm.mute.effect,/website and games/);
 assert.equal(dm.messages.length,0);assert.equal((await f.send("a","while muted")).status,403);
 const second=crypto.randomUUID();assert.equal((await f.send("staff","Staff",second)).status,201);
 assert.equal((await f.get("a")).messages[0].body,"Staff");
 assert.equal((await f.request("a","/chat/report",{id:second,reason:"other"})).status,200);
 assert.equal((await f.request("a","/chat/block",{target:f.actors.staff})).status,200);
 f.advance(900001);assert.equal((await f.send("a","After mute")).status,201);
});
test("scheduled expiration removes old chat and reports; preview otherwise fails closed",async()=>{
 const f=fixture();await f.accept("a");const id=crypto.randomUUID();
 await f.send("a","Soon old",id);await f.request("b","/chat/report",{id,reason:"other"});
 await f.request("a","/chat/delete",{id});assert.equal((await f.get("staff","/chat/moderation")).reports[0].body,"Soon old");
 f.advance(14*86400000+10);
 await f.worker.scheduled(null,f.env);assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chat_messages").get().n,0);assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chat_reports").get().n,0);
 f.env.CHAT_PREVIEW_ENABLED="no";assert.equal((await f.request("a")).status,404);
});
test("Axolotl RPG has its own feed and report queue, with shared rules and posting sanctions",async()=>{
 const f=fixture();await Promise.all([f.accept("a"),f.accept("staff")]);
 const general=crypto.randomUUID(),inGame=crypto.randomUUID();
 assert.equal((await f.send("a","Site room",general)).status,201);
 f.advance(2600);
 assert.equal((await f.request("a","/rpg-chat",{id:inGame,body:"RPG room"})).status,201);
 assert.equal((await f.get("b")).messages[0].id,general);
 assert.equal((await f.get("b","/rpg-chat")).messages[0].id,inGame);
 assert.equal((await f.request("b","/chat/report",{id:inGame,reason:"other"})).status,409);
 assert.equal((await f.request("b","/rpg-chat/report",{id:inGame,reason:"other"})).status,200);
 assert.equal((await f.get("staff","/rpg-chat/moderation")).reports[0].id,inGame);
 assert.equal((await f.get("staff","/chat/moderation")).reports.length,0);
 const mod={id:inGame,action:"mute",reason:"Chat moderation",durationMinutes:60};
 assert.equal((await f.request("a","/rpg-chat/moderation",mod)).status,403);
 assert.equal((await f.request("staff","/chat/moderation",mod)).status,404);
 assert.equal((await f.request("staff","/rpg-chat/moderation",mod)).status,200);
 assert.equal((await f.get("a")).mute.reason,"Chat moderation");
 assert.equal((await f.send("a","Muted in site room")).status,403);
 assert.equal((await f.request("a","/rpg-chat",{id:crypto.randomUUID(),body:"Muted in RPG room"})).status,403);
 assert.equal((await f.get("a","/rpg-chat")).messages[0].body,"RPG room");
});
test("staff can open a standalone chat mute without requiring a user report",async()=>{
 const f=fixture();await f.accept("a");const id=crypto.randomUUID();await f.send("a","Visible",id);
 const action={id,action:"mute",reason:"Test reason",durationMinutes:15};
 assert.equal((await f.request("staff","/chat/moderation",action)).status,200);
 assert.equal((await f.get("a")).mute.reason,"Test reason");
 assert.equal((await f.get("b")).messages[0].body,"Visible");
});

test("both rooms accept 250 characters, including emoji, and reject 251",async()=>{
 const f=fixture();await f.accept("a");
 for(const [route,ch] of [["/chat","x"],["/rpg-chat","🐱"]]){
  const tooLong=await f.request("a",route,{id:crypto.randomUUID(),body:ch.repeat(251)});
  assert.equal(tooLong.status,400);assert.match((await tooLong.json()).error,/250 characters/);
  assert.equal((await f.request("a",route,{id:crypto.randomUUID(),body:ch.repeat(250)})).status,201);
  assert.equal((await f.get("b",route)).messages[0].body,ch.repeat(250));
  f.advance(2501);
 }
});
test("screening requires disclosed rules consent and sends only eligible posts for review",async()=>{
 const screened=[],f=fixture({screenMessage:async text=>{screened.push(text);return {flagged:text.startsWith("hold"),severe:false};}});
 await f.accept("a");
 f.env.CHAT_OPENAI_MODERATION="yes";
 assert.equal((await f.get("a")).screening,true);
 assert.equal((await f.send("a","before agreeing")).status,403);
 await f.accept("a");
 assert.equal((await f.send("a","x".repeat(251))).status,400);
 assert.deepEqual(screened,[]);
 const id=crypto.randomUUID();
 const flagged=await f.send("a","hold for review",id);
 assert.equal(flagged.status,202);assert.equal((await flagged.json()).held,true);
 assert.equal((await f.send("a","hold for review",id)).status,200);
 assert.equal((await f.send("a","rate limited")).status,429);
 assert.deepEqual(screened,["hold for review"]);
 for(const who of ["a","b","staff"])assert.deepEqual((await f.get(who)).messages,[]);
 assert.equal((await f.request("b","/chat/moderation")).status,403);
 assert.equal((await f.request("b","/chat/moderation",{id,action:"approve"})).status,403);
 const reports=(await f.get("staff","/chat/moderation")).reports;
 assert.equal(reports[0].held,true);
 assert.deepEqual((await f.get("staff","/rpg-chat/moderation")).reports,[]);
 assert.equal((await f.request("staff","/chat/moderation",{id,action:"approve"})).status,200);
 assert.equal((await f.get("b")).messages[0].body,"hold for review");
 assert.deepEqual((await f.get("staff","/chat/moderation")).reports,[]);
 f.advance(2501);
 const rejectId=crypto.randomUUID();
 assert.equal((await f.request("a","/rpg-chat",{id:rejectId,body:"hold from RPG"})).status,202);
 assert.equal((await f.request("staff","/rpg-chat/moderation",{id:rejectId,action:"hide"})).status,200);
 assert.deepEqual((await f.get("b","/rpg-chat")).messages,[]);
 assert.equal((await f.get("a","/rpg-chat")).mute,null);
 f.advance(2501);
 assert.equal((await f.request("a","/rpg-chat",{id:crypto.randomUUID(),body:"clean after rejection"})).status,201);
 assert.equal((await f.get("b","/rpg-chat")).messages[0].body,"clean after rejection");
});
test("moderation downtime leaves the draft unpublished and retains the anti-spam rate slot",async()=>{
 let calls=0;const f=fixture({screenMessage:async()=>{calls++;throw Error("upstream unavailable");}});
 f.env.CHAT_OPENAI_MODERATION="yes";await f.accept("a");
 const response=await f.send("a","Keep this private if screening fails");
 assert.equal(response.status,503);
 assert.match((await response.json()).error,/wasn’t posted/);
 assert.equal((await f.send("a","retry immediately")).status,429);
 assert.equal(calls,1);
 assert.deepEqual((await f.get("b")).messages,[]);
 assert.deepEqual((await f.get("staff","/chat/moderation")).reports,[]);
 assert.equal(f.sql.prepare("SELECT body FROM chat_messages").get().body,"[not posted]");
});

test("repeat high-scoring harassment across rooms mutes posting only",async()=>{
 const f=fixture({screenMessage:async text=>({flagged:true,severe:text.startsWith("target")})});
 f.env.CHAT_OPENAI_MODERATION="yes";await f.accept("a");
 const one=await f.send("a","target one");assert.equal((await one.json()).autoMuted,false);
 f.advance(2501);
 const plain=await f.send("a","ordinary flagged content");assert.equal((await plain.json()).autoMuted,false);
 f.advance(2501);
 const id=crypto.randomUUID(),two=await f.request("a","/rpg-chat",{id,body:"target two"});
 assert.equal((await two.json()).autoMuted,true);
 const reason=(await f.get("a")).mute;
 assert.match(reason.reason,/Repeated targeted harassment/);
 assert.equal(reason.expires-reason.started,15*60000);
 assert.equal((await f.send("a","cannot post")).status,403);
 assert.equal((await f.get("a","/rpg-chat")).mute.expires,reason.expires);
 f.advance(15*60000+1);
 const after=await f.send("a","target three");assert.equal((await after.json()).autoMuted,false);
});
test("adult opt-out never exposes raw profanity to a minor or unknown-age viewer",async()=>{
 const f=fixture();await f.accept("a");
 const raw="a class shift: fuck fk f.u.c.k f*ck and f u c k";
 await f.send("a",raw);
 assert.equal((await f.get("a","/chat")).profanity,true);
 assert.equal((await f.get("a","/chat?profanity=off")).messages[0].body,raw);
 const minor=await f.get("b","/chat?profanity=off");
 assert.equal(minor.profanityLocked,true);assert.equal(minor.profanity,true);
 assert.equal(minor.messages[0].body,"a class shift: **** ** ******* **** and *******");
});

test("only the opted-in Live Server origins can reach hosted preview chat",async()=>{
 const f=fixture();
 const local="http://127.0.0.1:5502";
 assert.equal((await f.request("a","/rpg-chat",null,local)).status,404);
 f.env.CHAT_ALLOW_LIVE_SERVER="yes";
 for(const origin of [local,"http://localhost:5502"]){
  const r=await f.request("a","/rpg-chat",null,origin);
  assert.equal(r.status,200);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"),origin);
  assert.equal((await f.request(null,"/rpg-chat",null,origin)).status,401);
 }
 assert.equal((await f.request("a","/chat",null,"http://127.0.0.1:5500")).status,404);
 assert.equal((await f.request("a","/chat",null,"https://princesstg-creations.com")).status,404);
 f.env.CHAT_PREVIEW_ENABLED="no";
 assert.equal((await f.request("a","/chat",null,local)).status,404);
});

test("bootstrap still requires the verified owner role or an explicit invitation",()=>{
 const env={CHAT_PREVIEW_OWNER_ONLY_BOOTSTRAP:"yes"};
 assert.equal(mayUseChatPreview({},false,"owner"),false);
 assert.equal(mayUseChatPreview(env,false,"owner"),true);
 assert.equal(mayUseChatPreview(env,false,"admin"),false);
 assert.equal(mayUseChatPreview(env,false,"user"),false);
 assert.equal(mayUseChatPreview(env,true,"user"),true);
});

test("age lookup passes an exact URL string, never follows redirects and defaults to filtering", async(t)=>{
 const {verifiedAdultForChat}=await import("./chat-safety.mjs");
 let result=new Response(null,{status:302,headers:{location:"https://example.com"}});
 const hook=t.mock.method(globalThis,"fetch",async(url,init)=>{
  assert.equal(typeof url,"string");
  const u=new URL(url);
  assert.equal(u.origin,"https://firestore.googleapis.com");
  assert.equal(u.searchParams.get("mask.fieldPaths"),"birthDate");
  assert.equal(init.redirect,"manual");
  return result;
 });
 assert.equal(await verifiedAdultForChat("test-project","sample","fake"),false);
 result=Response.json({fields:{birthDate:{timestampValue:"2001-01-01T00:00:00Z"}}});
 assert.equal(await verifiedAdultForChat("test-project","sample","fake"),true);
 assert.equal(hook.mock.callCount(),2);
});
test("open preview admits eligible accounts only while moderation is configured",()=>{
 const env={CHAT_PREVIEW_SIGNED_IN_OPEN:"yes",CHAT_OPENAI_MODERATION:"yes",OPENAI_API_KEY:"mock-key"};
 for(const role of ["user","admin","owner"])assert.equal(mayUseChatPreview(env,false,role),true);
 for(const role of ["blocked","guest","banned",null])assert.equal(mayUseChatPreview(env,true,role),false);
 assert.equal(mayUseChatPreview({...env,OPENAI_API_KEY:""},false,"user"),false);
 assert.equal(mayUseChatPreview({...env,CHAT_OPENAI_MODERATION:"no"},false,"user"),false);
 assert.equal(mayUseChatPreview({...env,CHAT_PREVIEW_SIGNED_IN_OPEN:"no"},false,"user"),false);
});

test("RPG chat uses screened names from authenticated character saves only",async()=>{
 const screened=[];
 const f=fixture({screenMessage:async text=>{screened.push(text);return {flagged:text==="Unsafe Adventurer"};},rpgNames:{a:"Willow Fern",b:"Unsafe Adventurer"}});
 f.env.CHAT_OPENAI_MODERATION="yes";
 await Promise.all([f.accept("a"),f.accept("b"),f.accept("staff")]);
 const id=crypto.randomUUID();
 assert.equal((await f.request("a","/rpg-chat",{id,body:"Hello Willowfin",name:"Spoofed Name"})).status,201);
 assert.equal((await f.request("b","/rpg-chat",{id:crypto.randomUUID(),body:"Hi"})).status,201);
 const rpg=await f.get("b","/rpg-chat");
 assert.equal(rpg.messages.find(m=>m.id===id).name,"Willow Fern");
 assert.equal(rpg.messages.find(m=>m.id===id).mentionCode,"AAAAAAA");
 assert.equal(rpg.messages.find(m=>m.own).name,"Member BBBBBBB");
 assert.ok(screened.includes("Willow Fern"));
 assert.ok(!screened.includes("Spoofed Name"));
 assert.equal((await f.request("b","/rpg-chat/report",{id,reason:"other"})).status,200);
 assert.equal((await f.get("staff","/rpg-chat/moderation")).reports[0].name,"Willow Fern");
 f.advance(2600);
 assert.equal((await f.send("a","Site hello")).status,201);
 assert.equal((await f.get("b")).messages[0].name,"Member AAAAAAA");
});

test("RPG portraits refresh from authenticated cosmetics without leaking the save or appearing in site chat",async()=>{
 const profiles={a:{name:"Willow Fern",portrait:{skin:"#1a2b3c",gills:"#f6a8c2",head:"Crown",face:"inject:x",inventory:["private"],pronouns:"not public"}},b:{name:null,portrait:null}};
 const f=fixture({screenMessage:async()=>({flagged:false}),rpgProfiles:profiles});
 f.env.CHAT_OPENAI_MODERATION="yes";
 await f.accept("a");
 assert.equal((await f.request("a","/rpg-chat",{id:crypto.randomUUID(),body:"Farm check",portrait:{skin:"#000000"}})).status,201);
 let feed=await f.get("b","/rpg-chat");
 assert.equal(feed.messages[0].portrait.skin,"#1a2b3c");
 assert.equal(feed.messages[0].portrait.head,"Crown");
 assert.equal(feed.messages[0].portrait.face,"None");
 assert.equal(feed.messages[0].portrait.inventory,undefined);
 assert.equal(feed.messages[0].portrait.pronouns,undefined);
 profiles.a.portrait.skin="#bca123";
 f.advance(2600);
 assert.equal((await f.request("a","/rpg-chat",{id:crypto.randomUUID(),body:"Farm again"})).status,201);
 feed=await f.get("b","/rpg-chat");
 assert.ok(feed.messages.every(m=>m.portrait.skin==="#bca123"));
 f.advance(2600);
 assert.equal((await f.send("a","Site check")).status,201);
 const site=await f.get("b","/chat");
 assert.equal(Object.hasOwn(site.messages[0],"portrait"),false);
 assert.equal(site.messages[0].name,"Member AAAAAAA");
 profiles.a.portrait=null;
 f.advance(2600);
 assert.equal((await f.request("a","/rpg-chat",{id:crypto.randomUUID(),body:"Reset appearance"})).status,201);
 assert.ok((await f.get("b","/rpg-chat")).messages.every(m=>!Object.hasOwn(m,"portrait")));
});

test("production RPG chat must be explicitly enabled, with moderation and dedicated configuration",async()=>{
 const f=fixture({screenMessage:async()=>({flagged:false})});
 const prod="https://princesstg-creations.com";
 Object.assign(f.env,{RPG_CHAT_DEPLOYMENT:"production",RPG_CHAT_PUBLIC_ENABLED:"yes",CHAT_PREVIEW_SIGNED_IN_OPEN:"yes"});
 assert.equal((await f.request("a","/rpg-chat",null,prod)).status,404);
 Object.assign(f.env,{CHAT_OPENAI_MODERATION:"yes",OPENAI_API_KEY:"test-only",CHAT_ACTOR_SECRET:"x".repeat(32)});
 assert.equal((await f.request("a","/rpg-chat",null,origin)).status,404);
 assert.equal((await f.request("a","/chat",null,prod)).status,404);
 assert.equal((await f.request(null,"/rpg-chat",null,prod)).status,401);
 const read=await f.request("a","/rpg-chat",null,prod);
 assert.equal(read.status,200);
 assert.equal(read.headers.get("Access-Control-Allow-Origin"),prod);
 const {rules}=await read.json();
 assert.equal((await f.request("a","/rpg-chat",{id:crypto.randomUUID(),body:"Hello"},prod)).status,403);
 assert.equal((await f.request("a","/rpg-chat/rules",{accept:true,version:rules.version},prod)).status,200);
 assert.equal((await f.request("a","/rpg-chat",{id:crypto.randomUUID(),body:"Hello"},prod)).status,201);
 assert.equal(f.sql.prepare("SELECT body FROM chat_messages WHERE room='axolotl-rpg'").get().body,"Hello");
});
function universalFixture(){
 const f=fixture({screenMessage:async body=>({flagged:body.includes("held message"),severe:false}),rpgNames:{b:"RPG Axolotl"}});
 Object.assign(f.env,{CHAT_UNIVERSAL_ENABLED:"yes",CHAT_OPENAI_MODERATION:"yes",OPENAI_API_KEY:"test-screen",CHAT_ACTOR_SECRET:"actor-key-very-long-not-a-real-secret",CHAT_MINECRAFT_BRIDGE_SECRET:"minecraft-key-very-long-not-a-real-secret",CHAT_DISCORD_BRIDGE_SECRET:"discord-key-very-long-not-a-real-secret"});
 const bridge=(source,path,data,opts={})=>f.worker.fetch(new Request("https://chat.test/chat/bridge/"+path,{method:data?"POST":"GET",headers:{
  Authorization:"Bearer "+(opts.secret??f.env[source==="minecraft"?"CHAT_MINECRAFT_BRIDGE_SECRET":"CHAT_DISCORD_BRIDGE_SECRET"]),
  ...(data?{"Content-Type":"application/json"}:{}),...(opts.origin?{Origin:opts.origin}:{})
 },body:data?JSON.stringify(data):undefined}),f.env);
 const actorId="746e5f34-f212-4a1e-9eec-8ecbf2650cd0";
 const external=(body,id=crypto.randomUUID(),extra={})=>({id,actorId,name:"Minecraft Player",body,acceptedRules:true,...extra});
 return {...f,bridge,external};
}
test("universal activation renews consent, unifies new posts, and does not export old room-only history",async()=>{
 const f=universalFixture();f.env.CHAT_UNIVERSAL_ENABLED="no";
 await f.accept("a");const old=crypto.randomUUID();assert.equal((await f.send("a","Old room history",old)).status,201);
 f.env.CHAT_UNIVERSAL_ENABLED="yes";f.advance(2600);
 assert.equal((await f.get("a")).rules.accepted,false);
 assert.equal((await f.get("a")).messages.length,0);
 assert.equal((await f.send("a","Must reaccept")).status,403);
 await f.accept("a");await f.accept("b");
 assert.equal((await f.get("a")).messages[0].id,old);
 assert.equal((await f.get("b","/rpg-chat")).messages.length,0);
 const website=crypto.randomUUID(),rpg=crypto.randomUUID();
 assert.equal((await f.request("a","/chat",{id:website,body:"Website public",source:"discord"})).status,201);
 assert.equal((await f.request("b","/rpg-chat",{id:rpg,body:"RPG public",source:"minecraft"})).status,201);
 const all=await f.get("a");
 assert.deepEqual(all.messages.filter(m=>m.id!==old).map(m=>m.source).sort(),["rpg","website"]);
 assert.equal(all.messages.find(m=>m.id===rpg).name,"RPG Axolotl");assert.equal((await f.get("b","/rpg-chat")).messages.length,2);
 assert.deepEqual((await f.get("a","/chat?sources=rpg")).messages.map(m=>m.id),[rpg]);
 assert.equal((await f.get("a","/chat?sources=")).messages.length,0);
 assert.equal((await f.get("a","/chat?sources=unknown")).messages.length,0);
 assert.equal((await f.get("a","/chat?sources=minecraft")).messages.length,0);
 const relayed=await (await f.bridge("minecraft","feed?after=0")).json();
 assert.deepEqual(relayed.messages.map(m=>m.id),[website,rpg]);
 assert.ok(!relayed.messages.some(m=>m.id===old));
 assert.equal((await f.request("b","/rpg-chat/report",{id:website,reason:"other"})).status,200);
 assert.equal((await f.request("a","/rpg-chat/delete",{id:website})).status,200);
});
test("bridge requires distinct server keys, explicit acceptance, genuine platform IDs and no browser origin",async()=>{
 const f=universalFixture();
 assert.equal((await f.bridge("minecraft","feed",null,{secret:"wrong"})).status,401);
 assert.equal((await f.bridge("minecraft","feed",null,{origin})).status,401);
 assert.equal((await f.bridge("minecraft","publish",f.external("Public",crypto.randomUUID(),{acceptedRules:false}))).status,403);
 assert.equal((await f.bridge("minecraft","publish",f.external("Public",crypto.randomUUID(),{actorId:"bad"}))).status,400);
 assert.equal((await f.bridge("minecraft","publish",f.external("Public",crypto.randomUUID(),{source:"discord"}))).status,400);
 assert.equal((await f.bridge("minecraft","publish",f.external("/ptglink private-code"))).status,400);
 assert.equal((await f.bridge("minecraft","publish",f.external("Try /ptglink private-code"))).status,400);
 assert.equal((await f.bridge("minecraft","publish",f.external("secret@example.com"))).status,400);
 assert.equal((await f.bridge("discord","publish",f.external("Invalid Discord ID"))).status,400);
 f.env.CHAT_DISCORD_BRIDGE_SECRET=f.env.CHAT_MINECRAFT_BRIDGE_SECRET;
 assert.equal((await f.bridge("minecraft","feed")).status,401);
 f.env.CHAT_UNIVERSAL_ENABLED="no";assert.equal((await f.bridge("minecraft","feed")).status,404);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chat_messages").get().n,0);
});
test("bridges publish once, exclude their own source, retain no raw IDs, and enforce viewer profanity",async()=>{
 const f=universalFixture();await f.accept("a");await f.accept("b");
 const start=await (await f.bridge("minecraft","feed")).json();assert.deepEqual(start,{messages:[],cursor:"0"});
 const data=f.external("damn Minecraft message");
 assert.equal((await f.bridge("minecraft","publish",data)).status,201);
 assert.equal((await f.bridge("minecraft","publish",data)).status,200);
 const discord={id:crypto.randomUUID(),actorId:"123456789012345678",name:"Discord Member",body:"Discord damn",acceptedRules:true};
 assert.equal((await f.bridge("discord","publish",discord)).status,201);
 const mc=await (await f.bridge("minecraft","feed?after="+start.cursor)).json();
 const dc=await (await f.bridge("discord","feed?after=0")).json();
 assert.equal(mc.messages.length,1);assert.equal(mc.messages[0].source,"discord");assert.equal(mc.messages[0].body,"Discord ****");
 assert.equal(dc.messages.length,1);assert.equal(dc.messages[0].source,"minecraft");assert.equal(dc.messages[0].body,"**** Minecraft message");assert.equal(dc.messages[0].name,"Minecraft Player");
 assert.deepEqual(Object.keys(dc.messages[0]).sort(),["actor","body","created","id","name","source"]);
 assert.doesNotMatch(JSON.stringify(dc),/746e5f34/);assert.match(dc.messages[0].actor,/^[a-f0-9]{40}$/);
 assert.deepEqual((await (await f.bridge("discord","feed?after="+dc.cursor)).json()).messages,[]);
 assert.deepEqual((await (await f.bridge("minecraft","feed")).json()).messages,[]);
 assert.equal((await f.get("b","/chat?profanity=off")).messages.find(m=>m.id===data.id).body,"**** Minecraft message");
 assert.equal((await f.get("a","/rpg-chat?profanity=off")).messages.find(m=>m.id===data.id).body,"damn Minecraft message");
 const linkedActor=dc.messages[0].actor;
 assert.equal((await f.request("b","/rpg-chat/block",{target:linkedActor})).status,200);
 assert.ok(!(await f.get("b")).messages.some(m=>m.id===data.id));
 assert.equal((await f.request("staff","/rpg-chat/moderation",{id:data.id,action:"mute",reason:"Cross-platform mute",durationMinutes:15})).status,200);
 f.advance(2700);
 assert.equal((await f.bridge("minecraft","publish",f.external("Trying again"))).status,403);
});
test("held messages relay only when approved even after newer relay cursor advanced",async()=>{
 const f=universalFixture();await f.accept("a");await f.accept("staff");
 const held=f.external("held message");
 assert.equal((await f.bridge("minecraft","publish",held)).status,202);
 assert.equal((await f.send("a","Later accepted message")).status,201);
 const feed=await (await f.bridge("discord","feed?after=0")).json();
 assert.equal(feed.messages.length,1);assert.equal(feed.messages[0].source,"website");
 assert.equal((await f.get("staff","/rpg-chat/moderation")).reports[0].id,held.id);
 assert.equal((await f.request("staff","/rpg-chat/moderation",{id:held.id,action:"approve"})).status,200);
 const approved=await (await f.bridge("discord","feed?after="+feed.cursor)).json();
 assert.equal(approved.messages.length,1);assert.equal(approved.messages[0].id,held.id);
 assert.equal((await f.request("staff","/chat/moderation",{id:held.id,action:"hide"})).status,200);
 assert.ok(!(await (await f.bridge("discord","feed?after=0")).json()).messages.some(m=>m.id===held.id));
});
test("universal production site route is explicit and fails closed when the moderation gate is off",async()=>{
 const f=universalFixture();Object.assign(f.env,{RPG_CHAT_DEPLOYMENT:"production",RPG_CHAT_PUBLIC_ENABLED:"yes",CHAT_PREVIEW_SIGNED_IN_OPEN:"yes"});
 assert.equal((await f.request("a","/chat",null,"https://princesstg-creations.com")).status,200);
 assert.equal((await f.request("a","/chat",null,"https://bad.example")).status,404);
 f.env.CHAT_UNIVERSAL_ENABLED="no";assert.equal((await f.request("a","/chat",null,"https://princesstg-creations.com")).status,404);
 assert.equal((await f.request("a","/rpg-chat",null,"https://princesstg-creations.com")).status,200);
 f.env.CHAT_UNIVERSAL_ENABLED="yes";f.env.CHAT_OPENAI_MODERATION="no";
 assert.equal((await f.request("a","/rpg-chat",null,"https://princesstg-creations.com")).status,404);
});
test("authenticated Bedrock XUID identity stays distinct from Java and rejects overflow",async()=>{
 const f=universalFixture();
 const bedrock=f.external("Bedrock public",crypto.randomUUID(),{actorId:"bedrock:2535471623345601"});
 assert.equal((await f.bridge("minecraft","publish",bedrock)).status,201);
 assert.equal((await f.bridge("minecraft","publish",f.external("bad xuid",crypto.randomUUID(),{actorId:"bedrock:18446744073709551616"}))).status,400);
 assert.equal((await f.bridge("minecraft","publish",f.external("zero xuid",crypto.randomUUID(),{actorId:"bedrock:0"}))).status,400);
 assert.equal((await f.bridge("minecraft","publish",f.external("java public"))).status,201);
 const feed=await (await f.bridge("discord","feed?after=0")).json();
 assert.equal(new Set(feed.messages.map(m=>m.actor)).size,2);
});
test("private raw account-link codes are rejected and relay metadata expires with source text",async()=>{
 const f=universalFixture();await f.accept("a");
 assert.equal((await f.send("a","0123456789abcdef0123456789abcdef")).status,400);
 assert.equal((await f.bridge("minecraft","publish",f.external("0123456789abcdef0123456789abcdef"))).status,400);
 assert.equal((await f.send("a","public text")).status,201);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chat_universal_relay").get().n,1);
 f.advance(14*86400000+10);await f.worker.scheduled(null,f.env);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chat_universal_messages").get().n,0);
 assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM chat_universal_relay").get().n,0);
});
