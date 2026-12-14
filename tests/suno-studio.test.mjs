import test from "node:test";
import assert from "node:assert/strict";
import {chatBrief,importWordTiming,splitLyrics,lyricLines,lineTiming,subtitles,timedCues,count} from "../script/suno-studio-core.mjs";
import {createWorker} from "../workers/suno-studio/worker.mjs";

test("master draft splits losslessly at lines and preserves section boundaries when possible",()=>{
 const verse="[Verse]\n"+"a".repeat(410)+"\n";
 const chorus="[Chorus]\n"+"👾".repeat(301)+"\n";
 const long=verse+chorus+verse;
 assert.deepEqual(splitLyrics(long,500),[verse,chorus,verse]);
 assert.equal(splitLyrics(long,500).join(""),long);
 assert.equal(count("👾"),1);
 assert.throws(()=>splitLyrics("x".repeat(501),500),/single line/);
 const oversizedSection="[Verse]\r\n"+("이".repeat(300)+"\r\n").repeat(5);
 assert.equal(splitLyrics(oversizedSection,500).join(""),oversizedSection);
 assert.ok(splitLyrics(oversizedSection,500).every(p=>count(p)<=500));
});
test("handoff promises no exact controls, preserves lyrics verbatim and requests manual approval",()=>{
 const brief=chatBrief({genre:"Folk",vocals:"clean female",avoid:"growls"},"[Chorus]\nSave my exact words!",1,2);
 assert.match(brief,/@Suno/);assert.match(brief,/Wait for my approval/);assert.match(brief,/Extend/);
 assert.ok(brief.endsWith("[Chorus]\nSave my exact words!"));
 assert.match(chatBrief({vocals:"warm"},"",0,1,"more air"),/no generation/);
});
test("timing comes from observed words, preserves instrumental gaps and repeated choruses",()=>{
 const words=[["Oh",8,8.4],["night",8.4,9],["Oh",32,32.4],["night",32.4,33]].map(([text,start,end])=>({text,start,end,loss:0.12}));
 const rows=lineTiming(lyricLines("[Chorus]\nOh night\n[Bridge]\nnot sung\n[Chorus]\nOh night"),words,40);
 assert.deepEqual(rows.map(x=>[x.start,x.end]),[[8,9],[null,null],[32,33]]);
 const cues=timedCues(rows,40);
 assert.match(subtitles(cues,"srt"),/00:00:32,000 --> 00:00:33,000/);
 assert.match(subtitles(cues,"vtt"),/^WEBVTT/);
 assert.match(subtitles(cues,"lrc"),/\[00:08.00\]/);
 assert.throws(()=>timedCues([{text:"wrong",start:30,end:43}],40),/Check/);
});
const env={ALLOWED_ORIGINS:"https://preview.example",ELEVENLABS_API_KEY:"fixture"};
const auth=async req=>{if(req.headers.get("Authorization")!=="Bearer fixture-owner")throw Object.assign(Error("Owner access required."),{status:403});};
const headers={Origin:"https://preview.example",Authorization:"Bearer fixture-owner"};
test("owner guard precedes provider calls and CORS is exact",async()=>{
 let requests=0;
 const app=createWorker({authorize:auth,upstream:()=>{requests++;throw Error("unexpected");}});
 for(const role of ["admin","user","voice_studio"]) {
  const r=await app.fetch(new Request("https://worker.example/align",{method:"POST",headers:{...headers,Authorization:"Bearer "+role},body:"ignored"}),env);
  assert.equal(r.status,403);
 }
 const hostile=await app.fetch(new Request("https://worker.example/access",{headers:{...headers,Origin:"https://preview.example.other"}}),env);
 assert.equal(hostile.status,403);assert.equal(hostile.headers.get("Access-Control-Allow-Origin"),null);
 assert.equal(requests,0);
 const r=await app.fetch(new Request("https://worker.example/access",{headers}),{...env,ELEVENLABS_API_KEY:""});
 assert.deepEqual(await r.json(),{owner:true,alignmentEnabled:false});
});
test("sends actual file bytes and sung words only; returns compact timing",async()=>{
 const app=createWorker({authorize:auth,upstream:async(url,options)=>{
  assert.equal(url,"https://api.elevenlabs.io/v1/forced-alignment");
  assert.equal(options.headers["xi-api-key"],"fixture");
  assert.equal(options.body.get("text"),"Ocean blue\nOcean blue");
  assert.equal(await options.body.get("file").text(),"fake-audio");
  return Response.json({characters:[{}],words:[{text:"Ocean",start:17,end:18,loss:0.12}],loss:0.12});
 }});
 const body=new FormData();body.set("file",new Blob(["fake-audio"],{type:"audio/mpeg"}),"demo.mp3");body.set("text","[Chorus]\nOcean blue\n\n[Chorus]\nOcean blue");
 const r=await app.fetch(new Request("https://worker.example/align",{headers,method:"POST",body}),env);
 assert.equal(r.status,200);assert.equal(r.headers.get("Cache-Control"),"no-store");
 assert.deepEqual(await r.json(),{words:[{text:"Ocean",start:17,end:18,loss:0.12}],loss:0.12});
});
test("production auth checks a signature, verified email and live owner role", async t=>{
 const keys=await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
 const jwk={...await crypto.subtle.exportKey("jwk",keys.publicKey),kid:"studio-fixture"};
 t.mock.method(globalThis,"fetch",async url=>{
  assert.match(url,/googleapis\.com\/service_accounts/);
  return Response.json({keys:[jwk]});
 });
 const enc=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
 const now=Math.floor(Date.now()/1000),project="music-and-poetry";
 async function token(claims){
  const signed=enc({alg:"RS256",kid:jwk.kid})+"."+enc({aud:project,iss:"https://securetoken.google.com/"+project,
   sub:"fixture",iat:now,auth_time:now,exp:now+600,email_verified:true,...claims});
  return signed+"."+Buffer.from(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",keys.privateKey,new TextEncoder().encode(signed))).toString("base64url");
 }
 let profile={role:{stringValue:"owner"},status:{stringValue:"active"}},lookups=0;
 const app=createWorker({upstream:async(url,{headers})=>{
  assert.match(url,/\/documents\/users\/fixture$/);
  assert.match(headers.Authorization,/^Bearer /);lookups++;
  return Response.json({fields:profile});
 }});
 const config={...env,FIREBASE_PROJECT:project};
 const access=async jwt=>app.fetch(new Request("https://worker.example/access",{headers:{...headers,Authorization:"Bearer "+jwt}}),config);
 const signed=await token({});
 assert.equal((await access(signed+"x")).status,401);
 assert.equal((await access(await token({email_verified:false}))).status,401);
 assert.equal(lookups,0);
 assert.equal((await access(signed)).status,200);
 profile={role:{stringValue:"admin"},status:{stringValue:"active"}};
 assert.equal((await access(signed)).status,403);
 profile={role:{stringValue:"owner"},status:{stringValue:"archived"}};
 assert.equal((await access(signed)).status,403);
});
test("handoff preserves separate audio source, inspiration and exact saved Suno voice",()=>{
 const text=chatBrief({genre:"Metal"},"Verse",0,1,"",{
  audio:{kind:"catalog",id:"creative-peace",title:"Creative Peace"},
  inspiration:{kind:"suno",title:"https://suno.com/song/my-song"},voice:"My Voice"
 });
 assert.match(text,/Audio source: Use "Creative Peace".+id=creative-peace/);
 assert.match(text,/Inspiration only: Use "https:\/\/suno.com\/song\/my-song"/);
 assert.match(text,/saved Suno Custom Voice "My Voice"/);
 assert.match(text,/if they cannot be combined/);
 assert.doesNotMatch(chatBrief({},"",0,1,"refine drums",{voice:"private voice"}),/private voice/);
});
test("private Suno picker defers both choices to the connected chat independently",()=>{
 const text=chatBrief({},"",0,1,"",{audio:{kind:"suno-picker"},inspiration:{kind:"suno-picker"}});
 assert.match(text,/Audio source: Browse my connected Suno library/);
 assert.match(text,/Inspiration only: Browse my connected Suno library or playlists and let me choose separately/);
 assert.match(text,/Wait for my approval/);
});

test("imports Suno timing without upload and flags inferred words for review",()=>{
 const words=importWordTiming({status:"complete",words:[
  {word:"Ocean", start_s:8, end_s:8.3, success:true},
  {text:"blue", start:8.3, end:8.6, success:false}
 ]});
 assert.deepEqual(lineTiming(lyricLines("Ocean blue"),words,20).map(r=>[r.start,r.end,r.review]),[[8,8.6,true]]);
 assert.throws(()=>importWordTiming({status:"processing",words:[]}),/not ready/);
 assert.throws(()=>importWordTiming({words:[{text:"bad",start:3,end:2}]}),/numeric/);
});
