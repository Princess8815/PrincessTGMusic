import {test} from "node:test";
import assert from "node:assert/strict";
import {makeLocalMemberVoice} from "../scripts/member-local-voice.mjs";
import {safeDubDownload,wordsFromAlignment} from "../scripts/member-provider-tools.mjs";
const origin="http://127.0.0.1:5502";
const key="sty_".repeat(12),project="proj_starlight9",lang="lang_starlight9";
const signed="https://storage.googleapis.com/eleven-dubbing/"+project+"/"+lang+"/output.flac?X-Goog-Signature=mock";
const fakeMP3=new Uint8Array([73,68,51,4,9,1,2,3,4,5]);
const fakeWav=new Uint8Array([82,73,70,70,0,0,0,0,87,65,86,69]);
const align={characters:["H","i"," ","a","l","l"],character_start_times_seconds:[0,.1,.2,.3,.4,.5],character_end_times_seconds:[.1,.2,.3,.4,.5,.6]};
const words=[{text:"Hi",start:0,end:.2},{text:"all",start:.3,end:.6}];
function studio(tier){
 const calls=[];
 const handler=makeLocalMemberVoice({
  enabled:true,key,origin,pairCode:"12345678",verifyAccount:async token=>({uid:token.split(".")[0],mode:"site"}),
  memberTier:async()=>tier,
  fetchDownload:async(url,options)=>{assert.equal(url,signed);assert.equal(options.headers,undefined);assert.equal(options.redirect,"error");return new Response(new TextEncoder().encode("fLaCtest"));},
  fetchProvider:async(url,options)=>{
   calls.push({url,options});
   assert.equal(options.headers["xi-api-key"],key);
   if(url.includes("/v2/voices"))return Response.json({voices:[{voice_id:"roger",name:"Roger"}]});
   if(url.includes("/with-timestamps"))return Response.json({audio_base64:Buffer.from(fakeMP3).toString("base64"),alignment:align});
   if(url.endsWith("/v1/speech-to-text")){
    assert.equal(options.body.get("file").name,"member-media.wav");
    return Response.json({text:"Hi all",words:[...words,{text:key,start:1,end:2}],secret:key});
   }
   if(url.endsWith("/v1/dubbing/project")){
    assert.equal(options.body.get("target_language"),"es");
    return Response.json({project_id:project,language_ids:[lang]});
   }
   if(url.endsWith("/language/"+lang))return Response.json({status:"completed",outputs:{lossless_audio:signed}});
   return new Response(fakeMP3,{headers:{"Content-Type":"audio/mpeg"}});
  }
 });
 const go=(path,body,uid="member")=>handler(new Request(origin+"/member-local-voice/"+path,{
  method:body?"POST":"GET",headers:{Origin:origin,Authorization:"Bearer "+uid+".token.test",...(body&&!(body instanceof FormData)?{"Content-Type":"application/json"}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined
 }));
 return {go,calls};
}
const pair=async go=>{assert.equal((await go("pair",{code:"12345678"})).status,200);};
const generate=extra=>({script:"Hi all",voiceId:"roger",requestId:crypto.randomUUID(),...extra});
const media=(target)=>{const f=new FormData();f.set("file",new Blob([fakeWav],{type:"audio/wav"}),"clip.wav");if(target)f.set("targetLang",target);return f;};
test("only paid tiers can customize models, Aqualily+ alone gets timed generation",async()=>{
 for(const [tier,expected] of [["bubbles",403],["flowey",200],["aqualily",200]]){
  const {go,calls}=studio(tier);await pair(go);await go("voices");
  const r=await go("generate",generate({modelId:"eleven_multilingual_v2",pace:.9,stability:.3,style:.2}));
  assert.equal(r.status,expected);
  if(expected===200)assert.deepEqual(JSON.parse(calls.at(-1).options.body),{text:"Hi all",model_id:"eleven_multilingual_v2",voice_settings:{speed:.9,stability:.3,style:.2}});
  const timed=await go("generate",generate({timed:true}));
  assert.equal(timed.status,tier==="aqualily"?200:403);
  if(timed.ok)assert.deepEqual((await timed.json()).words,words);
 }
});
test("provider tools deny cross-tier and cross-account usage before any generation",async()=>{
 const {go,calls}=studio("flowey");await pair(go);
 assert.equal((await go("sfx",{prompt:"wind",seconds:5})).status,403);
 assert.equal((await go("transcribe",media())).status,403);
 assert.equal((await go("dub",media("es"))).status,403);
 assert.equal((await go("sfx",{prompt:"wind",seconds:5},"wrong")).status,403);
 assert.equal(calls.length,0);
});
test("paid effects and transcription use the member key and do not disclose raw responses",async()=>{
 const {go}=studio("aqualily");await pair(go);
 assert.equal((await go("sfx",{prompt:"wind",seconds:60})).status,400);
 assert.equal((await go("sfx",{prompt:"wind",seconds:2})).status,200);
 assert.equal((await go("sfx",{prompt:"wind",seconds:2})).status,200);
 assert.equal((await go("sfx",{prompt:"wind",seconds:2})).status,429);
 const r=await go("transcribe",media());
 assert.deepEqual(await r.json(),{text:"Hi all",words});
});
test("Marina jobs are opaque, limited to this peer and download without an ElevenLabs key",async()=>{
 const {go}=studio("marina");await pair(go);
 const {job}=await (await go("dub",media("es"))).json();
 assert.match(job,/^[0-9a-f-]{36}$/);
 assert.equal((await go("dub/"+job,undefined,"wrong")).status,403);
 assert.deepEqual(await (await go("dub/"+job)).json(),{status:"completed"});
 const audio=await go("dub/"+job+"/audio");assert.equal(audio.headers.get("Content-Type"),"audio/flac");assert.equal(await audio.text(),"fLaCtest");
 assert.equal(safeDubDownload(signed,project,lang),signed);
 assert.equal(safeDubDownload(signed.replace("storage.googleapis.com","localhost"),project,lang),null);
 assert.equal(safeDubDownload(signed.replace("eleven-dubbing","other-bucket"),project,lang),null);
 assert.equal(safeDubDownload(signed,project,"lang_wrongid"),null);
});
test("alignment validates array shape and uses actual boundaries, not estimates",()=>{
 assert.deepEqual(wordsFromAlignment(align),words);
 assert.deepEqual(wordsFromAlignment({characters:["x"],character_end_times_seconds:[0]}),[]);
});
