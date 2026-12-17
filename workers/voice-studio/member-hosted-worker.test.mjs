import test from "node:test";
import assert from "node:assert/strict";
import {makeHostedMemberWorker,MemberVoiceSession} from "./member-hosted-worker.mjs";
const origin="https://feat-axolotl-2-1-2-social-pr.princesstgcreations.pages.dev",root="https://private.example/member-local-voice/";
const key=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
const hash=async value=>Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))).toString("hex");
const env={MEMBER_VOICE_HOSTED_PREVIEW:"yes",MEMBER_VOICE_SESSION_WRAP_KEY:key,MEMBER_VOICE_OWNER_WORKSPACE_SHA256:await hash("owner-workspace")};
const memberSession=(st,e=env,workspace="member-workspace")=>new MemberVoiceSession(st,e,{provider:async(url)=>{
 assert.equal(url,"https://api.elevenlabs.io/v1/user");
 return Response.json({workspace_id:workspace});
}});
const request=(path,body,headers={})=>new Request(root+path,{method:body?"POST":"GET",headers:{Origin:origin,Authorization:"Bearer local.test.fixture","Content-Type":"application/json",...headers},body});
function state(){
 const map=new Map();
 return {map,storage:{get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),deleteAll:async()=>map.clear(),setAlarm:async()=>{},deleteAlarm:async()=>{}}};
}
test("requires exact origin, enabled env, authentication and a test account",async()=>{
 const tested=[];
 const worker=makeHostedMemberWorker({identify:async()=>({uid:"test-A",email:"test@example.invalid"}),tierFor:async()=>"bubbles"});
 const digest=[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("test@example.invalid")))].map(b=>b.toString(16).padStart(2,"0")).join("");
 const e={...env,MEMBER_VOICE_TEST_EMAIL_SHA256:digest,MEMBER_VOICE_SESSIONS:{idFromName(id){tested.push(id);return id;},get(){return new MemberVoiceSession(state(),env);}}};
 assert.equal((await worker.fetch(request("status",undefined,{Origin:"https://princesstg-creations.com"}),e)).status,403);
 assert.equal((await worker.fetch(request("status",undefined,{Authorization:""}),e)).status,401);
 assert.equal((await worker.fetch(request("status"),{...e,MEMBER_VOICE_HOSTED_PREVIEW:"no"})).status,503);
 assert.equal((await worker.fetch(request("status"),{...e,MEMBER_VOICE_TEST_EMAIL_SHA256:""})).status,403);
 assert.equal(tested.length,0);
 assert.deepEqual(await (await worker.fetch(request("status"),e)).json(),{tier:"bubbles",connected:false,maxCharacters:1000});
 assert.deepEqual(tested,["test-A"]);
 const local=await worker.fetch(request("status",undefined,{Origin:"http://127.0.0.1:5502"}),e);
 assert.equal(local.headers.get("Access-Control-Allow-Origin"),"http://127.0.0.1:5502");
 assert.equal((await local.json()).connected,false);
});
test("key is encrypted, restored on a new instance, scoped by UID and removed on disconnect",async()=>{
 const st=state(),fixture="fake_member_test_key_123456789000";
 const call=(s,path,body,uid="test-A")=>s.fetch(request(path,body,{"X-Internal-Member-Uid":uid,"X-Internal-Member-Tier":"bubbles"}));
 assert.equal((await call(memberSession(st),"connect",JSON.stringify({key:fixture}))).status,200);
 const saved=st.map.get("connection");
 assert.ok(saved.cipher instanceof ArrayBuffer);
 assert.ok(!new TextDecoder().decode(saved.cipher).includes(fixture));
 assert.equal((await call(memberSession(st),"status",undefined,"test-B")).status,503);
 const session=memberSession(st);
 const ready=await (await call(session,"status")).json();
 assert.equal(ready.connected,true);
 assert.ok(!JSON.stringify(ready).includes(fixture));
 assert.equal((await call(session,"connect",JSON.stringify({key:fixture}))).status,409);
 assert.deepEqual(await (await call(session,"disconnect","{}")).json(),{connected:false});
 assert.equal(st.map.size,0);
});

test("rejects all keys from the owner workspace before saving or using them",async()=>{
 const st=state(),session=memberSession(st,env,"owner-workspace");
 for(const key of ["member_supplied_owner_key_0000001","another_owner_workspace_key_00002"]){
  const r=await session.fetch(request("connect",JSON.stringify({key}),{"X-Internal-Member-Uid":"test-A","X-Internal-Member-Tier":"bubbles"}));
  assert.equal(r.status,403);
 }
 assert.equal(st.map.size,0);
});
test("legacy connections are revoked and an unverified workspace cannot be connected",async()=>{
 const st=state(),scope={"X-Internal-Member-Uid":"test-A","X-Internal-Member-Tier":"bubbles"};
 st.map.set("connection",{expires:Date.now()+100000,cipher:"legacy"});st.map.set("attempts",["old"]);
 const session=memberSession(st,env,null);
 assert.equal((await (await session.fetch(request("status",undefined,scope))).json()).connected,false);
 assert.equal(st.map.size,0);
 const connection=request("connect",JSON.stringify({key:"fake_member_test_key_123456789000"}),scope);
 assert.equal((await session.fetch(connection.clone())).status,422);
 const noSettings=memberSession(st,{...env,MEMBER_VOICE_OWNER_WORKSPACE_SHA256:""});
 assert.equal((await noSettings.fetch(connection)).status,503);
 assert.equal(st.map.size,0);
});

test("production serves verified regular members without a test list but isolates the preview",async()=>{
 const checks=[],uid="ordinary-member";
 const worker=makeHostedMemberWorker({identify:async()=>({uid,email:"some-member@example.invalid"}),tierFor:async()=>"aqualily"});
 const st=state(),publicEnv={...env,MEMBER_VOICE_AUDIENCE:"members",MEMBER_VOICE_ENABLED:"yes",MEMBER_VOICE_TEST_EMAIL_SHA256:"",
  MEMBER_VOICE_RATE_LIMIT:{limit:async input=>{checks.push(input.key);return {success:true};}},
  MEMBER_VOICE_CONNECT_LIMIT:{limit:async input=>{checks.push(input.key);return {success:true};}},
  MEMBER_VOICE_SESSIONS:{idFromName:id=>id,get:()=>memberSession(st)}
 };
 const site="https://princesstg-creations.com",head={Origin:site,"CF-Connecting-IP":"192.0.2.10"};
 assert.equal((await worker.fetch(request("status",undefined,head),{...publicEnv,MEMBER_VOICE_ENABLED:"no"})).status,503);
 assert.equal((await worker.fetch(request("status",undefined,head),{...publicEnv,MEMBER_VOICE_OWNER_WORKSPACE_SHA256:""})).status,503);
 assert.equal((await worker.fetch(request("status"),publicEnv)).status,403);
 assert.equal((await worker.fetch(request("status",undefined,{...head,Authorization:""}),publicEnv)).status,401);
 const status=await worker.fetch(request("status",undefined,head),publicEnv);
 assert.deepEqual(await status.json(),{tier:"aqualily",connected:false,maxCharacters:1000});
 assert.equal(status.headers.get("Access-Control-Allow-Origin"),site);
 assert.equal((await worker.fetch(request("connect",JSON.stringify({key:"regular_member_workspace_key_1234"}),head),publicEnv)).status,200);
 assert.deepEqual(checks,["192.0.2.10","192.0.2.10",uid]);
});
