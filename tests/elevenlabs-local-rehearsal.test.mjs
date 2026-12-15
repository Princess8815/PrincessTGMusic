import test from "node:test";
import assert from "node:assert/strict";
import {makeCommunityLocal} from "../scripts/community-local-server.mjs";

const origin="http://127.0.0.1:5502";
const token="synthetic.header.proof";
const testKey="synthetic_test_no_real_credentials_1234";
async function withServer(t,options={}){
 const attempts=[];
 const verifyAccount=async raw=>{
  if(raw===token)return {uid:"owner-id",owner:true,mode:"site"};
  if(raw==="other.header.proof")return {uid:"member-id",mode:"site"};
  if(raw==="emulator.header.proof")return {uid:"owner-id",owner:true,mode:"emulator"};
  throw Object.assign(Error("unauthenticated"),{status:401});
 };
 const server=makeCommunityLocal({verifyAccount,elevenLabsOptions:{enabled:true,origin,key:testKey,fetchProvider:async (url,init)=>{
  attempts.push({url,init});return new Response(new Uint8Array([73,68,51,0]),{headers:{"Content-Type":"audio/mpeg"}});
 },...options}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base="http://127.0.0.1:"+server.address().port;
 const call=(path,{site=origin,authorization=token,body}={})=>fetch(base+path,{
  method:body?"POST":"GET",headers:{Origin:site,Authorization:"Bearer "+authorization,...(body?{"Content-Type":"application/json"}:{})},
  ...(body?{body:JSON.stringify(body)}:{})
 });
 return {attempts,call};
}
const status="/elevenlabs-rehearsal/status",generate="/elevenlabs-rehearsal/generate";
const body=()=>({script:"Hello from Willowfin.",requestId:crypto.randomUUID()});
test("only the real owner can use the exact loopback origin; demo and emulator never get real usage",async t=>{
 const {call,attempts}=await withServer(t);
 assert.equal((await call(status)).status,200);
 for(const authorization of ["other.header.proof","emulator.header.proof","not.a.token"])
  assert.notEqual((await call(generate,{authorization,body:body()})).status,200);
 const demo=await (await call("/session",{body:{role:"marina"}})).json();
 assert.equal((await call(generate,{authorization:demo.token,body:body()})).status,401);
 assert.equal((await call(generate,{site:"http://localhost:5502",body:body()})).status,403);
 assert.equal((await call(generate,{site:"https://princesstg-creations.com",body:body()})).status,403);
 assert.equal(attempts.length,0);
});
test("only the configured real test member is admitted when a UID is pinned",async t=>{
 const {call}=await withServer(t,{uid:"member-id"});
 assert.equal((await call(status)).status,403);
 assert.equal((await call(status,{authorization:"other.header.proof"})).status,200);
});
test("successful request uses only the test workspace, returns MP3, and duplicates and the fourth attempt are blocked",async t=>{
 const {call,attempts}=await withServer(t);
 const once=body(),r=await call(generate,{body:once});
 assert.equal(r.status,200);assert.equal(r.headers.get("Content-Type"),"audio/mpeg");
 assert.equal(r.headers.get("X-Voice-Billing"),"isolated-elevenlabs-test-workspace");
 assert.equal(r.headers.get("Cache-Control"),"no-store");
 assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,3).toString(),"ID3");
 assert.match(attempts[0].url,/^https:\/\/api\.elevenlabs\.io\/v1\/text-to-speech\//);
 assert.equal(attempts[0].init.headers["xi-api-key"],testKey);
 assert.equal(JSON.parse(attempts[0].init.body).text,once.script);
 assert.equal((await call(generate,{body:once})).status,409);
 for(let i=0;i<2;i++)assert.equal((await call(generate,{body:body()})).status,200);
 assert.equal((await call(generate,{body:body()})).status,429);
 assert.equal(attempts.length,3);
});
test("disabled, invalid config and invalid payload fail closed without accepting browser keys",async t=>{
 const off=await withServer(t,{enabled:false}),missing=await withServer(t,{key:""}),active=await withServer(t);
 assert.equal((await off.call(status)).status,404);assert.equal((await missing.call(status)).status,503);
 assert.equal((await active.call(generate,{body:{...body(),key:testKey}})).status,400);
 assert.equal((await active.call(generate,{body:{...body(),script:"a".repeat(201)}})).status,400);
 assert.equal(active.attempts.length,0);
});
test("provider rejection is sanitized, and there is no key fallback",async t=>{
 let calls=0;
 const {call}=await withServer(t,{fetchProvider:async()=>{calls++;return new Response(testKey,{status:401});}});
 const r=await call(generate,{body:body()});
 assert.equal(r.status,422);assert(!((await r.text()).includes(testKey)));assert.equal(calls,1);
});
