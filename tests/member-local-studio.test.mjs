import test from "node:test";
import assert from "node:assert/strict";
import {makeCommunityLocal} from "../scripts/community-local-server.mjs";
import {makeLocalMemberVoice,readMemberTier} from "../scripts/member-local-voice.mjs";
import {localApprovedMusic} from "../scripts/member-local-music.mjs";
import {mkdtemp,mkdir,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";

const origin="http://127.0.0.1:5502",key="member_synthetic_key_never_real",serverCode="31549286";
const ownerKey="owner_synthetic_key_should_never_be_used";
const approved={id:"member-sample",title:"Approved Track",rightsCleared:true,ownerApproved:true,watermarkVerified:true,watermarkVersion:"princesstg-signal-v1",format:"mp3"};
const audio=Buffer.from([73,68,51,4,0,0,5]);
approved.sha256=createHash("sha256").update(audio).digest("hex");
approved.objectKey="approved-watermarked/"+approved.id+"-"+approved.sha256+".mp3";
const act={flowey:"flowey",aqualily:"aqualily",marina:"marina",bubbles:"bubbles",owner:"flowey",other:"aqualily"};
const verifyAccount=async token=>{
 const id=token.split(".")[0];
 if(id==="emulator")return {uid:"flowey",mode:"emulator"};
 if(!Object.hasOwn(act,id))throw Object.assign(Error("invalid"),{status:401});
 return {uid:id,owner:id==="owner",mode:"site"};
};
async function withServer(t,options={}){
 const calls=[],announces=[];
 const adapter=makeLocalMemberVoice({verifyAccount,
  enabled:true,key,origin,pairCode:serverCode,announce:c=>announces.push(c),memberTier:async(_,id)=>act[id],
  fetchProvider:async (url,init)=>{
   calls.push({url,init});
   if(url.endsWith("/v1/user/subscription"))return Response.json({tier:"creator",status:"active",character_count:42,character_limit:1000,next_character_count_reset_unix:1900000000,xi_api_key_preview:key,email:"not-shared@example.invalid",next_invoice:{amount_due_cents:1500}});
   if(url.includes("/v2/voices"))return Response.json({voices:[{voice_id:"personal",name:"Member voice",private:key,preview_url:"https://not-shared.invalid/"},{voice_id:"leak",name:key}],credits:42});
   return new Response(audio,{headers:{"Content-Type":"audio/mpeg"}});
  },...options
 });
 const call=(path,uid="flowey",body,site=origin)=>adapter(new Request(origin+"/member-local-voice/"+path,{
  method:body?"POST":"GET",headers:{Origin:site,Authorization:"Bearer "+uid+".mock.token",...(body?{"Content-Type":"application/json"}:{})},
  ...(body?{body:JSON.stringify(body)}:{})
 }));
 return {call,calls,announces};
}
test("member request adapter enforces tiers, exact loopback origin, signed account, and no balance fields",async t=>{
 const {call,calls,announces}=await withServer(t);
 assert.deepEqual(announces,[serverCode]);
 for(const uid of ["bubbles","flowey","aqualily","marina"]){
  const d=await (await call("status",uid)).json();
  assert.equal(d.canUseAdvancedTools,uid!=="bubbles");
  assert.equal(d.canUsePrincessMusic,["aqualily","marina"].includes(uid));
  assert(!Object.hasOwn(d,"limit"));
  assert(!Object.keys(d).some(x=>/credit|key|balance/i.test(x)));
 }
 assert.equal((await call("pair","emulator",{code:serverCode})).status,403);
 assert.equal((await call("pair","flowey",{code:serverCode},"https://princesstg-creations.com")).status,403);
 assert.equal(calls.length,0);
});
test("pairing, generation and disconnect expose only the member's voices and use only their key",async t=>{
 const {call,calls}=await withServer(t);
 assert.equal((await call("voices")).status,403);
 assert.equal((await call("pair","flowey",{code:serverCode,key})).status,403);
 assert.equal((await call("pair","flowey",{code:serverCode})).status,200);
 const response=await call("voices"), result=await response.text();
 assert.deepEqual(JSON.parse(result),{voices:[{id:"personal",name:"Member voice"}]});
 assert(!result.includes(key)&&!result.includes(ownerKey));
 assert.equal((await call("voices","other")).status,403);
 assert.equal((await call("voices","owner")).status,403);
 const valid={voiceId:"personal",requestId:crypto.randomUUID(),script:"Hello from Starlight."};
 assert.equal((await call("generate","flowey",{...valid,voiceId:"owner-only"})).status,400);
 assert.equal((await call("generate","flowey",{...valid,script:key})).status,400);
 const r=await call("generate","flowey",valid);
 assert.equal(r.headers.get("X-Voice-Billing"),"member-elevenlabs-workspace");
 assert.equal(r.headers.get("Cache-Control"),"no-store");
 assert.deepEqual(Buffer.from(await r.arrayBuffer()),audio);
 assert.equal((await call("generate","flowey",valid)).status,409);
 assert.equal(calls.length,2);
 assert(calls.every(x=>x.init.headers["xi-api-key"]===key&&x.init.redirect==="error"));
 assert.equal((await call("disconnect","flowey",{})).status,200);
 assert.equal((await call("generate","flowey",{...valid,requestId:crypto.randomUUID()})).status,404);
});
test("usage is paired to the free member’s own key and exposes only plan totals",async t=>{
 const {call,calls}=await withServer(t);
 assert.equal((await call("usage","bubbles")).status,403);
 assert.equal((await call("pair","bubbles",{code:serverCode})).status,200);
 assert.equal((await call("usage","owner")).status,403);
 assert.equal((await call("usage","other")).status,403);
 const response=await call("usage","bubbles");
 assert.equal(response.headers.get("Cache-Control"),"no-store");
 assert.deepEqual(await response.json(),{plan:"creator",status:"active",used:42,included:1000,resetUnix:1900000000});
 assert.equal(calls.length,1);
 assert.equal(calls[0].init.headers["xi-api-key"],key);
});
test("missing subscription permission doesn't block voices or generation",async t=>{
 const {call}=await withServer(t,{fetchProvider:async url=>{
  if(url.endsWith("/v1/user/subscription"))return new Response(key,{status:403});
  if(url.includes("/v2/voices"))return Response.json({voices:[{voice_id:"personal",name:"Member voice"}]});
  return new Response(audio,{headers:{"Content-Type":"audio/mpeg"}});
 }});
 await call("pair","bubbles",{code:serverCode});
 const r=await call("usage","bubbles");
 assert.equal(r.status,422);
 assert(!(await r.text()).includes(key));
 assert.equal((await call("voices","bubbles")).status,200);
 assert.equal((await call("generate","bubbles",{voiceId:"personal",requestId:crypto.randomUUID(),script:"Hello."})).status,200);
});
test("owner override is restricted to the real owner, not arbitrary test accounts",async t=>{
 const {call}=await withServer(t,{previewTier:"marina"});
 assert.equal((await (await call("status","flowey")).json()).tier,"flowey");
 assert.equal((await (await call("status","owner")).json()).tier,"marina");
});
test("a real free account can pair and generate an MP3 without unlocking paid tools",async t=>{
 const {call,calls}=await withServer(t);
 const d=await (await call("status","bubbles")).json();
 assert.equal(d.tier,"bubbles");assert.equal(d.canUseAdvancedTools,false);assert.equal(d.canUsePrincessMusic,false);
 assert.equal((await call("pair","emulator",{code:serverCode})).status,403);
 assert.equal((await call("pair","bubbles",{code:serverCode})).status,200);
 assert.equal((await call("voices","other")).status,403);
 assert.equal((await call("voices","bubbles")).status,200);
 const recording=await call("generate","bubbles",{voiceId:"personal",requestId:crypto.randomUUID(),script:"Hello from a free account."});
 assert.equal(recording.status,200);
 assert.equal(recording.headers.get("X-Voice-Billing"),"member-elevenlabs-workspace");
 assert.deepEqual(Buffer.from(await recording.arrayBuffer()),audio);
 assert.equal(calls.length,2);
 assert(calls.every(x=>x.init.headers["xi-api-key"]===key));
});
test("expired paid tiers fall back to Bubbles using only the member's own Firestore record",async ()=>{
 const got=await readMemberTier("member.token.claims","my id",async (url,init)=>{
  assert.match(url,/\/memberships\/my%20id\?/);
  assert.equal(init.headers.Authorization,"Bearer member.token.claims");
  return Response.json({fields:{tier:{stringValue:"marina"},expiresAt:{timestampValue:"2000-01-01T00:00:00Z"}}});
 });
 assert.equal(got,"bubbles");
});
test("an owner key cannot substitute for a missing member key",async t=>{
 const {call,calls,announces}=await withServer(t,{key:""});
 assert.equal((await call("pair","flowey",{code:serverCode})).status,503);
 assert.equal(calls.length+announces.length,0);
});
test("disabled service and rate-limited pairing never call the provider",async t=>{
 const off=await withServer(t,{enabled:false}), enabled=await withServer(t);
 assert.equal((await off.call("status")).status,404);
 for(let i=0;i<5;i++)assert.equal((await enabled.call("pair","flowey",{code:"11111111"})).status,403);
 assert.equal((await enabled.call("pair","flowey",{code:serverCode})).status,429);
 assert.equal(off.calls.length+enabled.calls.length,0);
});
test("local music only serves hash-verified approved copies to Aqualily+",async t=>{
 const folder=await mkdtemp(join(tmpdir(),"ptg-approved-"));
 t.after(()=>rm(folder,{recursive:true,force:true}));
 await mkdir(join(folder,"approved-watermarked"));
 await writeFile(join(folder,"approved-music.json"),JSON.stringify({schema:1,tracks:[approved]}));
 await writeFile(join(folder,approved.objectKey),audio);
 const assets=localApprovedMusic(folder);
 const a=await withServer(t,{musicAssets:assets}),f=await withServer(t,{musicAssets:assets});
 await a.call("pair","aqualily",{code:serverCode});await f.call("pair","flowey",{code:serverCode});
 assert.equal((await f.call("music","flowey")).status,403);
 assert.deepEqual((await (await a.call("music","aqualily")).json()).tracks.map(x=>x.title),[approved.title]);
 assert.deepEqual(Buffer.from(await (await a.call("music/"+approved.id,"aqualily")).arrayBuffer()),audio);
 await writeFile(join(folder,approved.objectKey),"unverified audio");
 assert.equal((await a.call("music/"+approved.id,"aqualily")).status,503);
});

test("the verified owner rehearsal catalog is not available to regular Aqualily accounts",async t=>{
 const fixture={size:1000,json:async()=>({schema:1,tracks:[approved]})};
 const assets={get:async name=>name==="approved-music.json"?fixture:null};
 const owner=await withServer(t,{ownerPreviewMusicAssets:assets,previewTier:"aqualily"});
 const regular=await withServer(t,{ownerPreviewMusicAssets:assets,previewTier:"aqualily"});
 assert.equal((await owner.call("pair","owner",{code:serverCode})).status,200);
 assert.equal((await regular.call("pair","aqualily",{code:serverCode})).status,200);
 assert.equal((await (await owner.call("status","owner")).json()).princessMusicAvailable,true);
 assert.equal((await (await regular.call("status","aqualily")).json()).princessMusicAvailable,false);
 assert.equal((await regular.call("music","aqualily")).status,503);
 assert.equal((await owner.call("music","owner")).status,200);
 assert.equal(owner.calls.length+regular.calls.length,0);
});
test("the combined local server no longer accepts terminal keys for Member Voice Studio",async t=>{
 let providerCalls=0;
 const server=makeCommunityLocal({verifyAccount,memberVoiceOptions:{enabled:true,key:ownerKey,origin,fetchProvider:async()=>{providerCalls++;}}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const status=await fetch("http://127.0.0.1:"+server.address().port+"/member-local-voice/status",{headers:{Origin:origin,Authorization:"Bearer flowey.mock.token"}});
 assert.equal(status.status,410);
 assert.equal(providerCalls,0);
});
