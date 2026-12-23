import {runMutedRadioBrowser} from "./radio-browser-harness.mjs";
import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,normalize,resolve,sep} from "node:path";
const chrome=process.env.CHROME_PATH??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Chrome required");
const root=process.cwd(),mock=`
export const auth={currentUser:{uid:"fixture-owner",getIdToken:async()=>"fixture-token"}},db={};
export const doc=(_db,...p)=>p.join("/"),getDocFromServer=async()=>({data:()=>({role:"owner",status:"active"})}),isActiveOwner=()=>true;
export const onAuthStateChanged=(a,cb)=>{queueMicrotask(()=>cb(a.currentUser));return ()=>{};};
export const getAudioIndex=async()=>[],loadAllSongs=async()=>[],audioLink=()=>null;
`;
const start=`<!doctype html><script type="module">
import {createVoiceHandoff} from "/script/radio-voice-handoff.mjs";
const row=await createVoiceHandoff({id:"fixture-voice-handoff",uid:"fixture-owner",title:"Ad script test",destination:"commercial",script:["[Kirstin]","Original attached script."].join(String.fromCharCode(10))});
location.replace("/pages/voice-studio.html?radioHandoff="+row.id);
</script>`;
const checkScript=`<script type="module">
import {getVoiceHandoff,listVoiceHandoffs} from "/script/radio-voice-handoff.mjs";
const $=id=>document.getElementById(id),check=(x,msg)=>{if(!x)throw Error(msg)};
const wait=async test=>{for(let i=0;i<240;i++){if(await test())return;await new Promise(r=>setTimeout(r,25))}throw Error("Timed out: "+String(test)+" | "+$("status").textContent+" | "+$("episodeProgress").textContent+" | "+$("radioHandoffStatus").textContent);};
try{
 let confirms=0;window.confirm=text=>{if(text.includes("characters may be billed"))confirms++;return true;};
 await wait(()=>$("episode").value.includes("Original attached script.")&&$("model").value==="fixture-model"&&$("status").textContent==="Ready.");
 check((await (await fetch("/mock-count")).json()).generates===0,"Script attachment charged generation");
 const file=new DataTransfer();file.items.add(new File([["[Kirstin]","Updated preview text."].join(String.fromCharCode(10))],"ad-script.txt",{type:"text/plain"}));$("episodeScriptFile").files=file.files;$("episodeScriptFile").dispatchEvent(new Event("change"));
 await wait(()=>$("episode").value.includes("Updated preview text."));
 check((await (await fetch("/mock-count")).json()).generates===0,"Text file attachment generated speech");
 $("buildEpisode").click();
 await wait(()=>$("episodeAudio").src&&$("status").textContent==="Ready."&&!$("sendRadioEpisode").disabled);
 check(confirms===1,"Existing billing confirmation was not shown exactly once");check($("episodeAudio").paused,"Preview autoplayed");
 check((await (await fetch("/mock-count")).json()).generates===1,"Unexpected number of mock generation calls");
 $("sendRadioEpisode").click();await wait(()=>$("radioHandoffStatus").textContent.includes("sent to Ad Builder"));
 const completed=await getVoiceHandoff("fixture-voice-handoff","fixture-owner");check(completed?.status==="ready"&&completed.durationSeconds===2,"Ad handoff missing rendered WAV");
 check(await getVoiceHandoff("fixture-voice-handoff","other-account")===null,"Cross-account handoff visible");
 $("radioEpisodeDestination").value="show";await wait(()=>$("status").textContent==="Ready.");$("sendRadioEpisode").click();
 await wait(()=>$("radioHandoffStatus").textContent.includes("sent to Show Builder"));
 const jobs=await listVoiceHandoffs("fixture-owner","show");check(jobs.some(j=>j.status==="ready"&&j.durationSeconds===2),"Host audio handoff not ready");
 check((await (await fetch("/mock-count")).json()).generates===1,"Direct send triggered a second generation");
 document.body.dataset.voiceResult="PASS";
}catch(e){document.body.dataset.voiceResult="FAIL: "+e.message;}
</script>`;
let generates=0;
const rate=44100,frames=rate*2,bytes=Buffer.alloc(44+frames*2);
bytes.write("RIFF",0);bytes.writeUInt32LE(bytes.length-8,4);bytes.write("WAVE",8);bytes.write("fmt ",12);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(rate,24);bytes.writeUInt32LE(rate*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write("data",36);bytes.writeUInt32LE(frames*2,40);
const server=createServer(async(req,res)=>{try{
 const path=new URL(req.url,"http://localhost").pathname;
 const json=(v)=>{res.setHeader("Content-Type","application/json");res.end(JSON.stringify(v));};
 if(path==="/"){res.setHeader("Content-Type","text/html");res.end(start);return;}
 if(path==="/mock-count"){json({generates});return;}
 if(path==="/mock-voice.js"){res.setHeader("Content-Type","text/javascript");res.end(mock);return;}
 if(path.startsWith("/mock-voice-api/")){
  if(req.headers.authorization!=="Bearer fixture-token")throw Error("Mock auth missing");
  const p=path.slice("/mock-voice-api".length);
  if(p==="/access"){json({kind:"owner"});return;}
  if(p==="/voices"){json({voices:[{name:"Kirstin",voice_id:"fixture-voice"}]});return;}
  if(p==="/models"){json([{name:"Fixture model",model_id:"fixture-model",can_do_text_to_speech:true}]);return;}
  if(p==="/credits"){json({character_count:0,character_limit:1000});return;}
  if(p==="/recordings"||p==="/voice-aliases"){json({results:[]});return;}
  if(p==="/generate"){if(req.method!=="POST")throw Error("Mock generation requires POST");let body="";for await(const chunk of req)body+=chunk;const data=JSON.parse(body);if(data.voiceId!=="fixture-voice"||!data.script.includes("Updated preview text"))throw Error("Wrong generated voice/script");generates++;json({ok:true});return;}
  if(p.startsWith("/audio/")){res.setHeader("Content-Type","audio/wav");res.end(bytes);return;}
  throw Error("Unknown mock voice endpoint "+p);
 }
 const loc=normalize(join(root,path));if(!loc.startsWith(root+sep))throw Error("outside");
 let body=await readFile(loc);
 if(path==="/pages/voice-studio.html"){body=body.toString().replace("</body>",checkScript+"</body>");res.setHeader("Content-Type","text/html");}
 else if(path==="/script/voice-studio.js"){
  // The real page, parser, confirmation, API flow, PCM renderer and direct
  // send handlers run; only upstream voice data and fixture WAV decode are mock.
  body=body.toString().replace(/from "(?:[.]\/(?:firebase|owner-access|audio-catalog|song-data)[.]js|https:\/\/www[.]gstatic[.]com\/firebasejs\/[^"]+)"/g,'from "/mock-voice.js"')
   .replace('const API="https://princesstg-voice-studio.transgirl1991.workers.dev";','const API="/mock-voice-api";')
   .replace('const ctx=new AudioContext({sampleRate:44100});','const ctx={sampleRate:44100,decodeAudioData:async raw=>{const v=new DataView(raw);if(v.getUint32(0)!==0x52494646)throw Error("wrong fixture audio");const length=v.getUint32(40,true)/2;return {length,duration:length/44100,numberOfChannels:1,getChannelData:()=>new Float32Array(length)};},close:async()=>{}};');
  res.setHeader("Content-Type","text/javascript");
 }else res.setHeader("Content-Type",path.endsWith(".css")?"text/css":"text/javascript");
 res.end(body);
}catch(e){res.statusCode=500;res.end(String(e));}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const profile=await mkdtemp(join(tmpdir(),"ptg-radio-voice-test-"));
try{
 await runMutedRadioBrowser({chrome,url:"http://127.0.0.1:"+server.address().port+"/",profile,resultKey:"voiceResult"});
 console.log("PASS: actual Episode Builder loaded tagged script and .txt attachment, generated only with existing explicit credit confirmation (mock), previewed WAV, sent to both radio builders without duplicate generation.");
}finally{server.close();if(resolve(profile).startsWith(resolve(tmpdir())+sep+"ptg-radio-voice-test-"))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150});}
