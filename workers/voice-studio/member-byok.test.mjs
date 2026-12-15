import assert from "node:assert/strict";
import test from "node:test";
import {handleMemberByok,memberByokCapability} from "./member-byok.mjs";

const origin="https://feat-member-voice-studio.princesstgcreations.pages.dev";
const env={
  VOICE_STUDIO_BYOK_MODE:"fixture",
  VOICE_STUDIO_BYOK_PREVIEW_ORIGIN:origin,
  VOICE_STUDIO_BYOK_PREVIEW_UIDS:"member01,owner01",
};
const member={uid:"member01",status:"active",tier:"Flowey",role:"user"};
const token="demo-elevenlabs-test-account";
const script={fixtureToken:token,voiceId:"demo-narrator",modelId:"demo-preview",script:"A fixture only."};
const request=(path,body,headers={},method="POST")=>new Request("https://worker.example"+path,{
  method,headers:{Origin:origin,"Content-Type":"application/json",...headers},
  ...(body===undefined?{}:{body:JSON.stringify(body)}),
});
const voices=(body={fixtureToken:token},headers={})=>request("/member/byok/voices",body,headers);
const generate=(body=script)=>request("/member/byok/generate",body);
const forbidden=async(req, e, identity)=>{
  assert.deepEqual(memberByokCapability(req,e,identity),{available:false,mode:"disabled"});
  assert.equal((await handleMemberByok(req,e,identity)).status,403);
};
test("production, wrong private origin, and missing config fail closed",async()=>{
  for (const e of [{},{...env,VOICE_STUDIO_BYOK_MODE:"live"},{...env,VOICE_STUDIO_BYOK_PREVIEW_ORIGIN:"https://princesstg-creations.com"},
    {...env,VOICE_STUDIO_BYOK_PREVIEW_ORIGIN:"https://princesstgcreations.pages.dev"},{...env,VOICE_STUDIO_BYOK_PREVIEW_UIDS:""}]) {
    await forbidden(voices(),e,member);
  }
  for (const Origin of ["https://princesstg-creations.com","https://fake.example","null",""]) await forbidden(voices(undefined,{Origin}),env,member);
});
test("only active allowlisted Flowey+ members or owner can connect",async()=>{
  for (const identity of [null,{...member,tier:"bubbles"},{...member,status:"suspended"},{...member,uid:"another"}]) await forbidden(voices(),env,identity);
  for(const identity of [member,{...member,tier:"aqualily"},{...member,tier:"marina"},{uid:"owner01",role:"owner",status:"active"}]) {
    const result=await handleMemberByok(voices(),env,identity);
    assert.equal(result.status,200);
    assert.equal(result.headers.get("Cache-Control"),"no-store");
    assert.equal((await result.json()).voices[0].voice_id,"demo-narrator");
  }
});
test("bad token, attempted real key, unknown fields, and unavailable item are rejected",async()=>{
  const suspicious="sk_fixture_not_a_real_api_key";
  const bad=await handleMemberByok(voices({fixtureToken:suspicious}),env,member);
  assert.equal(bad.status,401);
  assert.doesNotMatch(await bad.text(),new RegExp(suspicious));
  assert.equal((await handleMemberByok(voices({fixtureToken:token,apiKey:suspicious}),env,member)).status,400);
  assert.equal((await handleMemberByok(generate({...script,voiceId:"owner-personal-voice"}),env,member)).status,400);
  assert.equal((await handleMemberByok(generate({...script,script:"x".repeat(1001)}),env,member)).status,400);
  assert.equal((await handleMemberByok(generate({...script,script:"x".repeat(17000)}),env,member)).status,413);
  assert.equal((await handleMemberByok(voices(undefined,{"Content-Type":"text/plain"}),env,member)).status,415);
  assert.equal((await handleMemberByok(request("/member/byok/voices",undefined,{},"GET"),env,member)).status,405);
  assert.equal((await handleMemberByok(request("/member/byok/internal",{}),env,member)).status,404);
});
test("valid rehearsal makes a playable WAV without any outbound calls or charge", async(t)=>{
  const fetch = t.mock.method(globalThis,"fetch",()=>{throw new Error("Do not call a provider in preview");});
  const result=await handleMemberByok(generate(),env,member);
  assert.equal(fetch.mock.callCount(),0);
  assert.equal(result.status,200);
  assert.equal(result.headers.get("Content-Type"),"audio/wav");
  assert.equal(result.headers.get("X-Voice-Billing"),"fixture-none");
  const buffer=Buffer.from(await result.arrayBuffer());
  assert.equal(buffer.toString("ascii",0,4),"RIFF");
  assert.equal(buffer.toString("ascii",8,12),"WAVE");
  assert.equal(buffer.readUInt32LE(24),16_000);
  assert.equal(buffer.readUInt32LE(40),buffer.length-44);
  assert(buffer.subarray(44).some(v=>v!==0));
});
