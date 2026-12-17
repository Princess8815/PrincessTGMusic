import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {createVoiceStudioWorker} from "../workers/voice-studio/worker.mjs";

test("one scoped UID can exceed 10k without bypassing the shared budget or Voice Studio grant",async()=>{
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE voice_studio_access(uid TEXT PRIMARY KEY); CREATE TABLE recordings(id TEXT PRIMARY KEY, voice_id TEXT, model_id TEXT, script TEXT, created INTEGER, actor TEXT, state TEXT); INSERT INTO voice_studio_access VALUES('marina'),('another-user');");
 const insert=db.prepare("INSERT INTO recordings VALUES (?, 'voice1', 'model1', ?, ?, ?, 'ready')");
 for(const uid of ["marina","another-user","owner"]){
  insert.run(uid+"a","a".repeat(5000),Date.now(),uid);
  insert.run(uid+"b","b".repeat(5000),Date.now(),uid);
 }
 const originalFetch=globalThis.fetch;
 let calls=0,revokeOnReserve=false;
 globalThis.fetch=async()=>{calls++;return new Response(new Uint8Array([1]));};
 const env={VOICE_STUDIO_UNCAPPED_UID:"marina",DAILY_CHARACTER_LIMIT:"35000",ELEVENLABS_API_KEY:"test",AUDIO:{put:async()=>{}},DB:{
  prepare(sql){
   const bind=(...args)=>({
    first:async()=>db.prepare(sql).get(...args),
    run:async()=>{
     if(revokeOnReserve&&sql.startsWith("INSERT OR IGNORE INTO recordings"))db.prepare("DELETE FROM voice_studio_access WHERE uid='marina'").run();
     return {meta:db.prepare(sql).run(...args)};
    }
   }); return {...bind(),bind};
  }
 }};
 const worker=createVoiceStudioWorker({identify:async req=>{
  const uid=req.headers.get("X-Test-Identity");
  return {uid,email:"verified@example.com",role:uid==="owner"?"owner":"user",status:"active"};
 }});
 const request=(uid,id,path="/generate")=>worker.fetch(new Request("https://studio.test"+path,{
  method:"POST",headers:{"X-Test-Identity":uid},body:JSON.stringify({id,voiceId:"voice1",modelId:"model1",script:"One new line."})
 }),env);
 try{
  assert.equal((await request("another-user","other-capped")).status,429);
  assert.equal((await request("marina","marina-allowed")).status,201);
  assert.equal((await request("marina","forbidden","/access/grant")).status,403);
  assert.equal((await request("owner","owner-allowed")).status,201);
  env.DAILY_CHARACTER_LIMIT="30000";
  assert.equal((await request("marina","shared-cap")).status,429);
  assert.equal((await request("owner","owner-shared-cap")).status,429);
  env.DAILY_CHARACTER_LIMIT="35000";
  revokeOnReserve=true;
  assert.equal((await request("marina","revoke-race")).status,429);
  assert.equal((await request("marina","revoked")).status,403);
  assert.equal(calls,2);
 }finally{globalThis.fetch=originalFetch;db.close();}
});
