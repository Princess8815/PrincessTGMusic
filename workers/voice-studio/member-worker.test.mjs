import assert from "node:assert/strict";
import test from "node:test";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {makeMemberWorker} from "./member-worker.mjs";
export const origin="https://feat-member-voice-studio.princesstgcreations.pages.dev";
export function memberFixture({fetchProvider,mode="fixture",ledger="test"}={}){
 const sql=new DatabaseSync(":memory:");
 sql.exec(readFileSync(new URL("../ai/creative-wallet-test.sql",import.meta.url),"utf8"));
 sql.prepare("UPDATE creative_environment SET mode=?").run(ledger);
 const wrap=(s,args=[])=>{
  const st=sql.prepare(s);
  return {bind:(...v)=>wrap(s,v),run:async()=>({meta:st.run(...args)}),first:async()=>st.get(...args),all:async()=>({results:st.all(...args)})};
 };
 const env={DB:{prepare:wrap},MEMBER_VOICE_PREVIEW_ORIGIN:origin,MEMBER_VOICE_PREVIEW:"yes",MEMBER_VOICE_MODE:mode,CREATIVE_MODE:"test",MEMBER_VOICE_PREVIEW_UIDS:"owner,flowey,aqualily,marina,bubbles",VOICE_STUDIO_BYOK_PREVIEW_ORIGIN:origin,VOICE_STUDIO_BYOK_MODE:"fixture",VOICE_STUDIO_BYOK_PREVIEW_UIDS:"owner,flowey,aqualily,marina,bubbles"};
 const worker=makeMemberWorker({identify:async req=>{
  const uid=req.headers.get("Authorization")?.replace(/^Bearer /,"");
  if(!uid)throw Object.assign(Error("Sign in required"),{status:401});
  return {uid,tier:uid==="owner"?"marina":uid,staff:uid!=="regular",previewOwner:uid==="owner"};
 },fetchProvider:fetchProvider??(()=>{throw Error("Unexpected provider call");})});
 const call=(uid,path,data,requestOrigin=origin)=>worker.fetch(new Request("https://preview.example"+path,{
  method:data?"POST":"GET",headers:{Origin:requestOrigin,...(uid?{Authorization:"Bearer "+uid}:{}),...(data?{"Content-Type":"application/json"}:{})},body:data?JSON.stringify(data):undefined
 }),env);
 return {sql,env,call,worker};
}
const cs={script:"Hello, Willowfin!",voiceId:"demo-warm"};
test("fails closed on production, wrong origin, unknown identity and production wallet",async()=>{
 const f=memberFixture();const {call}=f;
 assert.equal((await call("owner","/member/status",null,"https://princesstg-creations.com")).status,403);
 assert.equal((await call(null,"/member/status")).status,401);
 assert.equal((await call("regular","/member/status")).status,403);
 assert.equal((await call("unknown","/member/status")).status,403);
 assert.equal((await call("bubbles","/member/catalog")).status,403);
 const live=memberFixture({ledger:"live"});
 assert.equal((await live.call("owner","/member/status")).status,503);
});
test("preview returns WAV, debits exactly once atomically, fails on changed quote",async()=>{
 const {call,sql}=memberFixture();
 assert.equal((await (await call("flowey","/member/catalog")).json()).balance,250);
 const credits=(await (await call("flowey","/member/quote",cs)).json()).credits;
 const req={...cs,confirmedCredits:credits,requestId:crypto.randomUUID()};
 assert.equal((await call("flowey","/member/generate",{...req,confirmedCredits:credits+1})).status,409);
 const out=await call("flowey","/member/generate",req);
 assert.equal(out.status,200);
 assert.equal(out.headers.get("X-Creative-Credits"),String(credits));
 assert.equal(new TextDecoder().decode((await out.arrayBuffer()).slice(0,4)),"RIFF");
 assert.equal((await call("flowey","/member/generate",req)).status,409);
 assert.equal((await (await call("flowey","/member/catalog")).json()).balance,250-credits);
 assert.deepEqual({...sql.prepare("SELECT kind,state FROM creative_requests").get()},{kind:"voice",state:"settled"});
 assert.equal((await call("flowey","/member/quote",{...cs,voiceId:"my-private-owner-clone"})).status,400);
});
test("saved voices are isolated across accounts and capped at 1, 5, and 10",async()=>{
 const {call}=memberFixture();
 for(const [uid,limit] of Object.entries({flowey:1,aqualily:5,marina:10})){
  assert.equal((await (await call(uid,"/member/status")).json()).voiceLimit,limit);
  const first={id:crypto.randomUUID(),name:uid,voiceId:"demo-warm"};
  assert.equal((await call(uid,"/member/presets",first)).status,201);
  for(let i=1;i<limit;i++) assert.equal((await call(uid,"/member/presets",{...first,id:crypto.randomUUID()})).status,201);
  assert.equal((await call(uid,"/member/presets",{...first,id:crypto.randomUUID()})).status,409);
  const rows=(await (await call(uid,"/member/presets")).json()).voices;
  assert.equal(rows.length,limit);assert.ok(rows.every(x=>x.name===uid&&x.active));
  assert.equal((await call("owner","/member/presets",{id:first.id,remove:true})).status,200);
  assert.equal((await (await call(uid,"/member/presets")).json()).voices.length,limit);
 }
});
test("personal fixture can generate without a wallet reservation; private music is not silently replaced",async()=>{
 const {call,sql}=memberFixture();
 const body={fixtureToken:"demo-elevenlabs-test-account",voiceId:"demo-narrator",modelId:"demo-preview",script:"Try this"};
 assert.equal((await call("flowey","/member/byok/generate",body)).headers.get("X-Voice-Billing"),"fixture-none");
 assert.equal((await call("flowey","/member/byok/generate",{...body,fixtureToken:"wrong"})).status,401);
 assert.equal(sql.prepare("SELECT count(*) FROM sqlite_master WHERE name='creative_requests'").get()["count(*)"],0);
 assert.equal((await call("flowey","/member-music")).status,403);
 assert.equal((await call("aqualily","/member-music")).status,503);
});
test("optional owner-only smoke uses isolated secret, never falls back, and releases a declined request",async()=>{
 let sent=[];
 const f=memberFixture({mode:"owner_smoke",fetchProvider:async(url,init)=>{
  sent.push([url,init]);return new Response(null,{status:429});
 }});
 Object.assign(f.env,{MEMBER_VOICE_ELEVENLABS_KEY:"server-fixture",MEMBER_VOICE_APPROVED_VOICES_JSON:'[{"id":"approved","name":"Approved"}]',MEMBER_VOICE_USD_PER_1000:"0.1",MEMBER_VOICE_SMOKE_DAILY:"10",MEMBER_VOICE_SMOKE_MONTHLY:"20"});
 assert.equal((await f.call("flowey","/member/catalog")).status,403);
 const data={...cs,voiceId:"approved",requestId:crypto.randomUUID()};
 const initial=await (await f.call("owner","/member/catalog")).json();
 const q=await (await f.call("owner","/member/quote",data)).json();
 assert.equal((await f.call("owner","/member/generate",{...data,confirmedCredits:q.credits})).status,502);
 assert.equal(sent.length,1);assert.equal(sent[0][1].headers["xi-api-key"],"server-fixture");
 assert.match(sent[0][0],/^https:\/\/api\.elevenlabs\.io\//);
 assert.equal((await (await f.call("owner","/member/catalog")).json()).balance,initial.balance);
});

test("blank invite lists allow only the verified owner in fixture mode",async()=>{
 const {env,call}=memberFixture();
 env.MEMBER_VOICE_PREVIEW_UIDS="";env.VOICE_STUDIO_BYOK_PREVIEW_UIDS="";
 assert.equal((await call("marina","/member/status")).status,403);
 const owner=await (await call("owner","/member/status")).json();
 assert.equal(owner.byok.available,true);
});
