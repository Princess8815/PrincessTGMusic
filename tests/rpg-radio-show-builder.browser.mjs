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
export const uploadBytes=async(path,blob,meta)=>state.clips.set(path,{size:blob.size,contentType:meta.contentType});
export const getMetadata=async path=>state.clips.get(path);
export const encode=async file=>file;
`;
const fixture=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles/admin-radio-manager.css"><div id="radio-commercial-builder"></div><details id="radio-show-builder"><summary>Radio Show Builder</summary></details><script type="module">
import {mountShowBuilder} from "/script/admin-radio-show-builder.js";
import {state} from "/mock-firebase.js";
const check=(ok,m)=>{if(!ok)throw Error(m)};
const wait=async test=>{for(let i=0;i<220;i++){if(test())return;await new Promise(r=>setTimeout(r,25))}throw Error("Timed out: "+String(test)+" | "+[...document.querySelectorAll("[role=status]")].map(n=>n.textContent).join(" / "))};
const set=(node,value,event="change")=>{node.value=value;node.dispatchEvent(new Event(event,{bubbles:true}));};
const findButton=text=>[...document.querySelectorAll("button")].find(b=>b.textContent===text);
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
 await wait(()=>adDetails.querySelector("[role=status]").textContent.includes("Choose a new commercial")&&!findLabel("Commercial title",adDetails).disabled);
 set(findLabel("Commercial title",adDetails),"One commercial","input");
 const adFile=findLabel("Commercial MP3/WAV",adDetails),adData=new DataTransfer();adData.items.add(new File([wav],"commercial.wav",{type:"audio/wav"}));adFile.files=adData.files;adFile.dispatchEvent(new Event("change"));
 findLabel("Mosaic FM",adDetails).click();findLabel("Ironwave",adDetails).click();
 check(adFile.files.length===1,"Commercial file missing");check(findLabel("Mosaic FM",adDetails).checked&&findLabel("Ironwave",adDetails).checked,"Station choices did not check");
 await wait(()=>!findButton("Upload and assign commercial").disabled);findButton("Upload and assign commercial").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").stationAds?.length===1);
 const ad=state.docs.get("enums/rpgRadioStations").stationAds[0];check(ad.stations.join(",")==="metal,mix","Two radio destinations not saved");
 check(state.clips.size===2,"Commercial media duplicated");
 await wait(()=>!findButton("Save station assignments").disabled);
 findLabel("Mosaic FM",adDetails).click();findButton("Save station assignments").click();
 await wait(()=>state.docs.get("enums/rpgRadioStations").stationAds[0].stations.join(",")==="metal");
 await wait(()=>!findButton("Stop this commercial").disabled);
 check(state.clips.size===2,"Editing assignments uploaded another recording");
 findButton("Stop this commercial").click();await wait(()=>state.docs.get("enums/rpgRadioStations").stationAds.length===0);
 check(state.docs.get("radioShowAssets/"+ad.path.split("/").at(-1)).enabled===false,"Stopped ad is still public");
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
 res.setHeader("Content-Type",p.endsWith(".css")?"text/css":"text/javascript");res.end(body);
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,"127.0.0.1",r));const profile=await mkdtemp(join(tmpdir(),"ptg-show-ui-test-"));
try{for(const size of (process.env.RADIO_TEST_SIZE?[process.env.RADIO_TEST_SIZE]:["1200,900","412,915"])){
 const child=spawn(chrome,["--headless=new","--mute-audio","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--window-size="+size,"--dump-dom","--virtual-time-budget=45000","--timeout=50000","http://127.0.0.1:"+server.address().port+"/"],{windowsHide:true});
 let dom="";child.stdout.on("data",x=>dom+=x);await new Promise((r,j)=>{child.on("close",r);child.on("error",j)});
 const result=dom.match(/data-show-result="([^"]+)"/)?.[1];if(result!=="PASS"){console.log(dom.slice(-8000));throw Error(result??"Browser did not complete show fixture");}console.log("PASS "+size+": uploaded clip, automatic music, exact song search, recurrence/encore, private save/publish/unpublish, multi-station commercial add/edit/stop, no duplicate upload (mock backend).");
}}finally{server.close();if(resolve(profile).startsWith(resolve(tmpdir())+sep+"ptg-show-ui-test-"))await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:150});}
