import {chatRequestError} from "../script/community-local-auth.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import {once} from "node:events";
import {makeCommunityLocal} from "../scripts/community-local-server.mjs";

test("loopback preview uses the real Workers with separate chat rooms, Friends, and test voice credits",async t=>{
 const server=makeCommunityLocal();server.listen(0,"127.0.0.1");await once(server,"listening");
 t.after(()=>server.close());
 const base="http://127.0.0.1:"+server.address().port,Origin="http://127.0.0.1:5501";
 const call=(path,body,token)=>fetch(base+path,{method:body?"POST":"GET",headers:{Origin,...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})},body:body?JSON.stringify(body):undefined});
 const login=async role=>(await (await call("/session",{role})).json()).token;
 const a=await login("aqualily"),b=await login("flowey"),mod=await login("moderator");
 assert.equal((await fetch(base+"/chat",{headers:{Origin:"https://princesstg-creations.com"}})).status,403);
 assert.equal((await call("/chat")).status,401);
 const first=await (await call("/chat",null,a)).json();
 assert.equal(first.rules.accepted,false);
 assert.equal((await call("/chat/rules",{accept:true,version:first.rules.version},a)).status,200);
 assert.equal((await call("/chat",{id:crypto.randomUUID(),body:"This is site chat."},a)).status,201);
 assert.deepEqual((await (await call("/rpg-chat",null,a)).json()).messages,[]);
 const {messages}=await (await call("/chat",null,mod)).json();
 assert.equal(messages[0].body,"This is site chat.");
 for(const [token,label] of [[a,"Test Aqualily"],[b,"Test Flowey"]])assert.equal((await call("/friends",{action:"enable",label},token)).status,200);
 const {profile}=await (await call("/friends",null,b)).json();
 const request=await call("/friends",{action:"request",code:profile.code},a);
 assert.ok(request.ok);
 const {connections}=await (await call("/friends",null,b)).json();
 assert.equal((await call("/friends",{action:"accept",id:connections[0].id},b)).status,200);
 const {balance}=await (await call("/member/catalog",null,a)).json();assert.equal(balance,250);
 const sample={voiceId:"demo-warm",script:"Local fixture"};
 const {credits}=await (await call("/member/quote",sample,a)).json();
 const audio=await call("/member/generate",{...sample,requestId:crypto.randomUUID(),confirmedCredits:credits},a);
 assert.equal(audio.status,200);
 assert.equal(Buffer.from(await audio.arrayBuffer()).subarray(0,4).toString(),"RIFF");
 assert.equal((await (await call("/member/catalog",null,a)).json()).balance,250-credits);
});

test("two site identities get accurate authors and the same-room stream updates without sharing demo data",async t=>{
 const token=(account)=>"test."+Buffer.from(JSON.stringify({sub:account,exp:Date.now()/1000+90})).toString("base64url")+".signed";
 const identity=new Map([[token("a"),{uid:"a",name:"Willow",staff:false}],[token("b"),{uid:"b",name:"Harbor",staff:false}]]);
 // Only the verifier is replaced. Route auth, room separation and stream are real.
 const server=makeCommunityLocal({verifyAccount:async token=>identity.get(token)});
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const ctrl=new AbortController();t.after(()=>{ctrl.abort();server.closeAllConnections();server.close();});
 const base="http://127.0.0.1:"+server.address().port,Origin="http://127.0.0.1:5501";
 const call=(path,body,key)=>fetch(base+path,{method:body?"POST":"GET",signal:ctrl.signal,headers:{Origin,...(body?{"Content-Type":"application/json"}:{}),...(key?{Authorization:"Bearer "+key}:{})},body:body?JSON.stringify(body):undefined});
 const [a,b]=identity.keys();
 assert.equal((await call("/chat/events",null,token("forged"))).status,401);
 for(const key of [a,b]){
  const {rules}=await (await call("/chat",null,key)).json();
  assert.equal((await call("/chat/rules",{accept:true,version:rules.version},key)).status,200);
 }
 const stream=await call("/chat/events",null,b);
 assert.match(stream.headers.get("Content-Type"),/^text\/event-stream/);
 const reader=stream.body.getReader(),decoder=new TextDecoder();
 assert.match(decoder.decode((await reader.read()).value),/event: ready/);
 await call("/chat",{id:crypto.randomUUID(),body:"Message from Willow"},a);
 let timer;try{
  const result=await Promise.race([reader.read(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("No live event")),1200);})]);
  assert.match(decoder.decode(result.value),/event: change/);
 }finally{clearTimeout(timer);void reader.cancel();}
 await call("/chat",{id:crypto.randomUUID(),body:"Message from Harbor"},b);
 const feed=async (path,key)=>(await (await call(path,null,key)).json()).messages;
 const asA=await feed("/chat",a),asB=await feed("/chat",b);
 assert.deepEqual(asA.map(x=>[x.name,x.own]),[["Willow",true],["Harbor",false]]);
 assert.deepEqual(asB.map(x=>[x.name,x.own]),[["Willow",false],["Harbor",true]]);
 assert.ok(asA.every(x=>/^[A-F0-9]{7}$/.test(x.mentionCode)));
 assert.deepEqual(await feed("/rpg-chat",b),[]);
 const demo=(await (await call("/session",{role:"flowey"})).json()).token;
 assert.deepEqual(await feed("/chat",demo),[]);
});

test("the demo-only server response tells an already signed-in member to restart, not sign out",()=>{
 const stale="Sign in to use Global Chat.";
 assert.match(chatRequestError(401,stale,true),/older chat server.*community-local-server\.mjs.*Stay signed in/);
 assert.equal(chatRequestError(401,stale,false),stale);
 const verified="An active, email-verified site account is required.";
 assert.equal(chatRequestError(403,verified,true),verified);
 const expired="Sign in again to use chat.";
 assert.equal(chatRequestError(401,expired,true),expired);
});

test("local screening is opt-in and never sends demo or emulator posts to OpenAI",async t=>{
 const sent=[];
 const server=makeCommunityLocal({
  verifyAccount:async token=>({uid:token,mode:token.startsWith("emulator")?"emulator":"site"}),
  moderationEnabled:true,moderationKey:"fixture",
  screenMessage:async(text,key)=>{sent.push([text,key]);return {flagged:true,severe:false};}
 });
 server.listen(0,"127.0.0.1");await once(server,"listening");
 t.after(()=>server.close());
 const base="http://127.0.0.1:"+server.address().port,Origin="http://127.0.0.1:5501";
 const call=(route,body,token)=>fetch(base+route,{method:body?"POST":"GET",headers:{
  Origin,...(body?{"Content-Type":"application/json"}:{}),...(token?{Authorization:"Bearer "+token}:{})
 },body:body?JSON.stringify(body):undefined});
 const demo=(await (await call("/session",{role:"flowey"})).json()).token;
 for(const [token,enabled] of [[demo,false],["emulator.e.fixture",false],["site.s.fixture",true]]){
  const feed=await (await call("/chat",null,token)).json();
  assert.equal(feed.screening,enabled);
  assert.equal((await call("/chat/rules",{accept:true,version:feed.rules.version},token)).status,200);
  assert.equal((await call("/chat",{id:crypto.randomUUID(),body:"x".repeat(251)},token)).status,400);
  const posted=await call("/chat",{id:crypto.randomUUID(),body:enabled?"site fixture":"local-only fixture"},token);
  assert.equal(posted.status,enabled?202:201);
  assert.equal((await (await call("/chat",null,token)).json()).messages.length,enabled?0:1);
 }
 assert.deepEqual(sent,[["site fixture","fixture"]]);
});
