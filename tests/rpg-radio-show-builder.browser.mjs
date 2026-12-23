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
export const app={},db={},auth={currentUser:{uid:"fixture-staff"}},usingLocalFirebaseEmulators=false,verifyStaff=async()=>true;
export const state={docs:new Map(),clips:new Map()};
export const doc=(_db,...path)=>path.join("/"),collection=doc;
export const getDocFromServer=async path=>({data:()=>state.docs.get(path)});
export const getDocsFromServer=async path=>({docs:[...state.docs].filter(([k])=>k.startsWith(path+"/")).map(([k,v])=>({id:k.split("/").at(-1),data:()=>v}))});
export const setDoc=async(path,value)=>state.docs.set(path,structuredClone(value));
export const runTransaction=async(_db,fn)=>fn({get:getDocFromServer,set:(path,value)=>state.docs.set(path,{...state.docs.get(path),...structuredClone(value)})});
export const Timestamp={now:()=>Date.now(),fromMillis:v=>v};
export const getStorage=()=>({}),ref=(_s,path)=>path;
export const uploadBytes=async(path,blob,meta)=>state.clips.set(path,{size:blob.size,contentType:meta.contentType,blob});
export const getMetadata=async path=>state.clips.get(path);
export const getBlob=async path=>state.clips.get(path)?.blob;
export const encode=async file=>file;
`;
const fixture=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles/admin-radio-manager.css"><script>addEventListener("error",e=>document.body.dataset.showResult="SCRIPT ERROR: "+(e.message||"module load failure"));addEventListener("unhandledrejection",e=>document.body.dataset.showResult="PROMISE ERROR: "+e.reason)</script><div id="radio-commercial-builder"></div><details id="radio-show-builder"><summary>Radio Show Builder</summary></details><script type="module">
import {mountShowBuilder} from "/script/admin-radio-show-builder.js";
import {state} from "/mock-firebase.js";
import {createVoiceHandoff,completeVoiceHandoff,getVoiceHandoff} from "/script/radio-voice-handoff.mjs";
const check=(ok,m)=>{if(!ok)throw Error(m)};
const wait=async test=>{for(let i=0;i<220;i++){if(await test())return;await new Promise(r=>setTimeout(r,25))}throw Error("Timed out: "+String(test)+" | "+[...document.querySelectorAll("[role=status]")].map(n=>n.textContent).join(" / "))};
const set=(node,value,event="change")=>{node.value=value;node.dispatchEvent(new Event(event,{bubbles:true}));};
const findButton=(text,within=document)=>[...within.querySelectorAll("button")].find(b=>b.textContent===text);
const findLabel=(text,within=document)=>[...within.querySelectorAll("label")].find(l=>l.textContent.startsWith(text+" "))?.querySelector("input,select");
try{
 window.confirm=()=>true;
 const tracks=Array.from({length:8},(_,i)=>({title:"Fixture "+i,path:"audio/Fixture "+i+".mp3",durationSeconds:55+i,genres:["Metal"]}));
 const rows=tracks.map(t=>({...t,duration:t.durationSeconds,stream:"fixture",editable:true,future:false}));
 const root=document.querySelector("details"),builder=mountShowBuilder(root,document.querySelector("#radio-commercial-builder"));
 builder.setCatalog({rows,stations:[{id:"mix",label:"Mosaic FM",regular:tracks},{id:"metal",label:"Ironwave",regular:tracks}]},{});
 root.open=true;
 await wait(()=>findButton("New show")&&!findButton("Save private draft").disabled||document.querySelector(".radio-show-editor")?.hidden===false);
 set(findLabel("Show name"),"Fixture show","input");
 const source=findLabel("Segment type"),song=findLabel("Choose a song");findButton("3. Insert normal broadcast music").click();findButton("Insert normal broadcast song").click();
 await wait(()=>root.querySelectorAll(".radio-show-segments li").length===1);
 findButton("2. Choose one of my songs").click();set(findLabel("Search your music library"),"Fixture 2","input");
 check(song.options.length===2,"Search did not isolate recording");set(song,tracks[2].path);findButton("Add selected song").click();
 await wait(()=>root.querySelectorAll(".radio-show-segments li").length===2);
 set(source,"audio");
 const rate=8000,frames=rate*2,wav=new ArrayBuffer(44+frames*2),v=new DataView(wav),bytes=new Uint8Array(wav);
 const txt=(o,s)=>{for(let i=0;i<s.length;i++)bytes[o+i]=s.charCodeAt(i)};txt(0,"RIFF");v.setUint32(4,36+frames*2,true);txt(8,"WAVE");txt(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);txt(36,"data");v.setUint32(40,frames*2,true);
 const data=new DataTransfer();data.items.add(new File([wav],"fixture.wav",{type:"audio/wav"}));
 const file=root.querySelector('input[type=file]');file.files=data.files;file.dispatchEvent(new Event("change"));set(findLabel("Clip title"),"Private intro");findButton("Upload and add audio piece").click();
 await wait(()=>root.querySelectorAll(".radio-show-segments li").length===3);
 const lines=[...root.querySelectorAll(".radio-show-segments li")];check(lines[2].textContent.includes("Private intro"),"Audio clip not added");
 lines[2].querySelector("button").click();check(root.querySelectorAll(".radio-show-segments li")[1].textContent.includes("Private intro"),"Reordering failed");
 findButton("Add airtime / encore").click();findButton("Add airtime / encore").click();
 const [first,second]=root.querySelectorAll(".radio-show-airing");
 set(findLabel("Recurs",first),"weekly");set(findLabel("Station",second),"metal");set(findLabel("Local time",second),"10:30");findLabel("Encore / rerun",second).click();
 findButton("Save private draft").click();await wait(()=>[...state.docs.keys()].some(k=>k.startsWith("radioShowDrafts/")));
 await wait(()=>!findButton("Publish schedule").disabled);findButton("Publish schedule").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations")?.shows?.length===1);
 const show=state.docs.get("enums/rpgRadioStations").shows[0];check(show.segments.map(s=>s.type).join(",")==="music,audio,song","Wrong show segment order");
 check(show.airings.length===2&&show.airings[0].repeat==="weekly"&&show.airings[1].encore,"Schedule recurrence/encore missing");check(!JSON.stringify(show).includes("token="),"Published token leaked");
 await wait(()=>!findButton("Stop future airings").disabled);findButton("Stop future airings").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").shows.length===0);
 check([...state.docs.entries()].some(([k,v])=>k.startsWith("radioShowAssets/")&&v.enabled===false),"Asset not disabled on unpublish");
 const adDetails=document.querySelector("#radio-commercial-builder details");adDetails.open=true;
 await wait(()=>adDetails.querySelector("[role=status]").textContent.includes("Save a reusable commercial privately")&&!findLabel("Commercial title",adDetails).disabled);
 set(findLabel("Commercial title",adDetails),"One commercial","input");
 const adFile=findLabel("Commercial MP3/WAV",adDetails),adData=new DataTransfer();adData.items.add(new File([wav],"commercial.wav",{type:"audio/wav"}));adFile.files=adData.files;adFile.dispatchEvent(new Event("change"));
 findLabel("Mosaic FM",adDetails).click();findLabel("Ironwave",adDetails).click();
 check(adFile.files.length===1,"Commercial file missing");check(findLabel("Mosaic FM",adDetails).checked&&findLabel("Ironwave",adDetails).checked,"Station choices did not check");
 await wait(()=>!findButton("Upload and save commercial").disabled);findButton("Upload and save commercial").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").stationAds?.length===1);
 const ad=state.docs.get("enums/rpgRadioStations").stationAds[0];check(ad.stations.join(",")==="metal,mix","Two radio destinations not saved");
 check(state.clips.size===2,"Commercial media duplicated");
 await wait(()=>!findButton("Save station assignments").disabled);
 findLabel("Mosaic FM",adDetails).click();findButton("Save station assignments").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").stationAds[0].stations.join(",")==="metal");
 await wait(()=>!findButton("Stop regular rotation").disabled);
 check(state.clips.size===2,"Editing assignments uploaded another recording");
 findButton("Stop regular rotation").click();await wait(()=>state.docs.get("enums/rpgRadioStations").stationAds.length===0);
 check(state.docs.get("radioShowAssets/"+ad.path.split("/").at(-1)).enabled===false,"Stopped ad is still public");
 check([...state.docs.values()].some(v=>v.draft?.pools?.adLibrary===true&&v.draft.segments[0].id===ad.id),"Inactive ad missing from staff-only library");
 // Static archived ads and saved inactive ads are directly reusable in the show.
 findButton("4. Insert a premade commercial").click();
 const adSearch=findLabel("Search commercial library"),adChoice=findLabel("Choose a commercial");
 set(adSearch,"legacy voice","input");check(adChoice.options.length===1,"Archived ads shown without opt-in filter");
 findLabel("Include archived / superseded ads").click();check(adChoice.options.length===4,"All three archived variants missing");
 set(adChoice,"clip:ad-music-from-the-year-coming.mp3");findButton("Insert selected commercial").click();
 await wait(()=>root.querySelectorAll(".radio-show-segments li").length===4);
 set(adSearch,"One commercial","input");set(adChoice,ad.id);findButton("Insert selected commercial").click();
 await wait(()=>root.querySelectorAll(".radio-show-segments li").length===5);
 await wait(()=>!findButton("Publish schedule").disabled);findButton("Publish schedule").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").shows.length===1);
 const adShow=state.docs.get("enums/rpgRadioStations").shows[0];
 check(adShow.segments.slice(-2).map(s=>s.type).join(",")==="ad,ad","Show did not persist explicit ad segments");
 check(adShow.segments.at(-1).adId===ad.id,"Stored managed ad identity wrong");
 const gate=state.docs.get("radioShowAssets/"+ad.path.split("/").at(-1));
 check(gate.enabled&&gate.showId===adShow.id&&gate.availableAt>Date.now(),"Private managed ad not gated to first airing");
 check(state.docs.get("enums/rpgRadioStations").stationAds.find(a=>a.id===ad.id)?.stations.length===0,"Manual show ad incorrectly entered regular rotation");
 check(state.clips.size===2,"Inserting premade ads created duplicate uploads");
 await wait(()=>!findButton("Stop future airings").disabled);findButton("Stop future airings").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").shows.length===0);
 check(state.docs.get("radioShowAssets/"+ad.path.split("/").at(-1)).enabled===false,"Show-only commercial not revoked after stopping show");
 check(state.docs.get("enums/rpgRadioStations").stationAds.length===0,"Inactive commercial metadata leaked in public registry");

 // Build a new sequential commercial from audio pieces, then reuse a saved ad
 // as an input. Actual WAV assembly, mocked silent-file decoder and upload.
 findButton("New commercial").click();
 const adBuilder=adDetails.querySelector(".radio-ad-assembly");adBuilder.open=true;
 const partsFile=findLabel("Audio pieces (one or multiple)",adBuilder),partData=new DataTransfer();
 partData.items.add(new File([wav],"first-piece.wav",{type:"audio/wav"}));partData.items.add(new File([wav],"second-piece.wav",{type:"audio/wav"}));
 partsFile.files=partData.files;partsFile.dispatchEvent(new Event("change"));
 findButton("Add audio pieces").click();await wait(()=>adBuilder.querySelectorAll("ol li").length===2);
 let pieces=adBuilder.querySelectorAll("ol li");pieces[1].querySelector("button").click();
 check(adBuilder.querySelector("ol li").textContent.includes("second-piece"),"Ad reorder failed");
 pieces=adBuilder.querySelectorAll("ol li");pieces[1].querySelector("button:last-child").click();
 check(adBuilder.querySelectorAll("ol li").length===1,"Remove audio piece failed");
 set(findLabel("Search premade commercials",adBuilder),"One commercial","input");set(findLabel("Existing commercial",adBuilder),ad.id);
 findButton("Add existing commercial").click();await wait(()=>adBuilder.querySelectorAll("ol li").length===2);
 findButton("Render sequential preview").click();const preview=adBuilder.querySelector("audio");
 check(!preview.hidden&&preview.paused,"Preview should be rendered but never autoplay");
 const rendered=new DataView(await (await fetch(preview.src)).arrayBuffer());
 check(rendered.getUint32(0)===0x52494646&&rendered.getUint32(40,true)===44100*4*4,"Sequential four-second PCM preview invalid");
 findButton("Use assembled audio for this commercial").click();
 set(findLabel("Commercial title",adDetails),"Built fixture","input");
 findLabel("Mosaic FM",adDetails).click();findLabel("Ironwave",adDetails).click();
 await wait(()=>!findButton("Save assembled commercial").disabled);findButton("Save assembled commercial").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").stationAds.length===1);
 const built=state.docs.get("enums/rpgRadioStations").stationAds.find(a=>a.title==="Built fixture");
 check(built&&built.durationSeconds===4&&built.stations.join(",")==="metal,mix","Built commercial not saved with precise length and assignments");
 check(state.clips.size===3,"Ad builder uploaded more than one final recording");
 check([...state.docs.values()].filter(v=>v.draft?.pools?.adLibrary===true).length===2,"Private reusable ad choices were not preserved");
  // Mock a user-reviewed existing Episode Builder WAV handoff, no paid calls.
 const voiceWav=new Blob([wav],{type:"audio/wav"}),adVoice=adBuilder.querySelector(".radio-voice-handoff");
 const adJob=await createVoiceHandoff({uid:"fixture-staff",destination:"commercial",title:"Voice Studio ad piece",script:["[Kirstin]","Commercial voice."].join(String.fromCharCode(10))});
 await completeVoiceHandoff(adJob.id,"fixture-staff",voiceWav);
 adVoice.open=true;await wait(()=>findLabel("Rendered recording",adVoice).options.length>1);
 set(findLabel("Rendered recording",adVoice),adJob.id);findButton("Import previewed audio into Ad Builder",adVoice).click();
 await wait(()=>adBuilder.querySelectorAll("ol li").length===3);
 await wait(()=>findButton("Import previewed audio into Ad Builder",adVoice).disabled);
 await wait(async()=>await getVoiceHandoff(adJob.id,"fixture-staff")===null);
 check(state.clips.size===3,"Ad voice import uploaded local assembly before save");
 const hostJob=await createVoiceHandoff({uid:"fixture-staff",destination:"show",title:"Voice Studio host intro",script:["[Kirstin]","Welcome to the show."].join(String.fromCharCode(10))});
 await completeVoiceHandoff(hostJob.id,"fixture-staff",voiceWav);
 const hostVoice=root.querySelector(".radio-show-voice-tools .radio-voice-handoff");hostVoice.open=true;
 await wait(()=>findLabel("Rendered recording",hostVoice).options.length>1);
 set(findLabel("Insert Voice Studio host audio at"),"2");set(findLabel("Rendered recording",hostVoice),hostJob.id);
 findButton("Import previewed audio into Show Builder",hostVoice).click();
 await wait(()=>root.querySelectorAll(".radio-show-segments li").length===6);
 check(root.querySelectorAll(".radio-show-segments li")[2].textContent.includes("Voice Studio host intro"),"Host segment inserted at wrong timeline position");
 await wait(()=>findButton("Import previewed audio into Show Builder",hostVoice).disabled);
 await wait(async()=>await getVoiceHandoff(hostJob.id,"fixture-staff")===null);
 check(state.clips.size===4,"Host clip was not saved once to private storage");
 check(state.docs.get("enums/rpgRadioStations").shows.length===0,"Voice Studio import unexpectedly published show");
  check(document.documentElement.scrollWidth<=innerWidth+4,"Mobile width overflow");
 document.body.dataset.showResult="PASS";
}catch(error){document.body.dataset.showResult="FAIL: "+error.message;}
</script>`;
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,"http://localhost"),p=url.pathname;
 if(p==="/"){res.setHeader("Content-Type","text/html");res.end(fixture);return;}
 if(p==="/mock-firebase.js"){res.setHeader("Content-Type","text/javascript");res.end(mock);return;}
 const loc=normalize(join(root,p));if(!loc.startsWith(root))throw Error("outside");
 let body=await readFile(loc);
 if(p==="/script/admin-radio-show-builder.js"){body=body.toString().replace(/from "(?:[.]\/firebase[.]js|[.]\/staff-auth[.]js|[.]\/admin-song-audio[.]js[^"]*|https:\/\/www[.]gstatic[.]com\/firebasejs\/[^"]+)"/g,'from "/mock-firebase.js"');
 // Under Chromium's virtual clock, asynchronous native audio metadata decoding
 // can lose the race on overloaded machines. For this silent WAV fixture only,
 // read its real sample count/duration from the header; production is unchanged.
 const from=body.indexOf("async function clipDuration(blob){"),to=body.indexOf("const clone=",from);
 if(from>=0&&to>from)body=body.slice(0,from)+'async function clipDuration(blob){const v=new DataView(await blob.arrayBuffer());if(v.getUint32(0)!==0x52494646)throw Error("fixture WAV header");return v.getUint32(40,true)/v.getUint32(28,true); }\n'+body.slice(to);
 }
 if(p==="/script/radio-ad-assembly.js"){
  body=body.toString();const from=body.indexOf("export async function decodeAdAudio(blob){");
  if(from>=0)body=body.slice(0,from)+'export async function decodeAdAudio(blob){const v=new DataView(await blob.arrayBuffer());if(v.getUint32(0)!==0x52494646)throw Error("fixture WAV");const rate=v.getUint32(24,true),channels=v.getUint16(22,true),frames=v.getUint32(40,true)/(2*channels);return normalizeAdPcm({sampleRate:rate,channels:Array.from({length:channels},(_,ch)=>Float32Array.from({length:frames},(_,i)=>v.getInt16(44+2*(i*channels+ch),true)/32768))});}';
 }
 res.setHeader("Content-Type",p.endsWith(".css")?"text/css":"text/javascript");res.end(body);
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const profile=await mkdtemp(join(tmpdir(),"ptg-show-ui-test-"));
try{for(const size of (process.env.RADIO_TEST_SIZE?[process.env.RADIO_TEST_SIZE]:["1200,900","412,915"])){
 const result=await runMutedRadioBrowser({chrome,url:"http://127.0.0.1:"+server.address().port+"/",size,profile,resultKey:"showResult"});
 console.log("PASS "+size+": uploaded clip, automatic music, exact song search, recurrence/encore, private save/publish/unpublish, multi-station commercial library, manual archived/saved ads, sequential Ad Builder, direct reviewed Voice Studio WAV imports into both builders, no duplicate upload or auto-publish (mock backend).");
}}finally{server.close();if(resolve(profile).startsWith(resolve(tmpdir())+sep+"ptg-show-ui-test-"))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150});}
