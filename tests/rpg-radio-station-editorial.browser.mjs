import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {existsSync} from "node:fs";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,normalize} from "node:path";
const chrome=process.env.CHROME_PATH??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Chrome is required.");
const fixture=`<script type="module">
import {mountRadioEditorial} from "/script/admin-radio-editorial.js";
const wait=()=>new Promise(r=>setTimeout(r,30));
const until=async cond=>{for(let i=0;i<100;i++){if(cond())return;await wait()}throw Error(status()?.textContent||"UI timeout")};
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const stationRows=[{id:"rock",label:"Rock",tracks:[{path:"audio/One.mp3",title:"One",durationSeconds:8}]},{id:"custom-new",label:"New",tracks:[]}];
window.registry={names:{"custom-new":"New"},songs:{fixture:{mode:"off"}}};window.uploads=new Map();
const root=document.querySelector("#radio-editorial-app");
const manager=mountRadioEditorial(root,{registryRef:{},staff:async()=>"staff",assertUser:()=>{},reload:async()=>manager.setData(stationRows,window.registry,new Map())});
const status=()=>root.querySelector('[role="status"]');
const click=text=>[...root.querySelectorAll("button")].find(b=>b.textContent===text).click();
const select=(el,value)=>{el.value=value;el.dispatchEvent(new Event("change"));};
try{
 manager.setData(stationRows,window.registry,new Map());
 root.querySelector("details").open=true;
 const [station,track]=root.querySelectorAll("select");
 const [name,title,file]=root.querySelectorAll("input");
 select(station,"rock");name.value="Guitar Radio";click("Save station name");
 await until(()=>station.selectedOptions[0]?.text==="Guitar Radio"&&!station.disabled);
 select(track,"audio/One.mp3");title.value="Renamed";click("Save track");
 await until(()=>track.selectedOptions[0]?.text==="Renamed"&&!track.disabled);
 click("Remove track");click("Confirm removal");await until(()=>!window.registry.editorTracks.rock["audio/One.mp3"]?.title&&track.options.length===1&&!track.disabled);
 select(station,"custom-new");
 const audio=await fetch("/rpg/assets/radio/ad-axkea.mp3").then(r=>r.blob());
 const dt=new DataTransfer();dt.items.add(new File([audio],"Radio fixture.mp3",{type:"audio/mpeg"}));file.files=dt.files;file.dispatchEvent(new Event("change"));
 click("Add MP3");
 await until(()=>track.selectedOptions[0]?.text==="Radio fixture"&&!track.disabled);
 check(window.uploads.size===1,"MP3 was not uploaded");
 check(track.value.startsWith("radio-station-media/custom-new/"),"Upload used wrong folder");
 check(Object.keys(window.registry.songs).length===1,"Song list was modified");
 window.rejectRadioWrite=true;
 file.files=dt.files;file.dispatchEvent(new Event("change"));click("Save track");
 await until(()=>status().textContent.includes("Fixture transaction rejection")&&!track.disabled);
 check(window.uploads.size===1,"A rejected replacement left an orphan or deleted the active MP3");
 window.rejectRadioWrite=false;
 click("Remove station from radio");click("Confirm removal");
 await until(()=>!Array.from(station.options).some(o=>o.value==="custom-new"));
 check(window.uploads.size===0,"Removed station still had an uploaded MP3");
 document.body.dataset.result="PASS";
}catch(e){document.body.dataset.result="FAIL: "+e.message;}
</script>`;
const stubs={
 "/script/firebase.js":"export const app={options:{storageBucket:'test.appspot.com'}},auth={},db={},usingLocalFirebaseEmulators=false;",
 "/firebase-storage.js":"export const getStorage=()=>({}),connectStorageEmulator=()=>{},ref=(s,p)=>p,uploadBytes=async (p,f)=>window.uploads.set(p,f),deleteObject=async p=>window.uploads.delete(p);",
 "/firebase-firestore.js":"export const getDocFromServer=async()=>({data:()=>structuredClone(window.registry)});export const runTransaction=async (db,fn)=>fn({get:async()=>({data:()=>structuredClone(window.registry)}),set:(ref,data)=>{if(window.rejectRadioWrite)throw Error(\"Fixture transaction rejection\");Object.assign(window.registry,data)}});"
};
const root=process.cwd();
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,"http://localhost");
  const p=url.pathname==="/"?"/pages/admin.html":url.pathname;
  const path=normalize(join(root,p));
  if(!path.startsWith(root))throw Error("outside");
  let body=stubs[p]??await readFile(path);
  if(p.endsWith(".html"))body=body.toString().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace("</body>",fixture+"</body>");
  if(p.endsWith("admin-radio-editorial.js"))body=body.toString().replace(/https:\/\/www\.gstatic\.com\/firebasejs\/13\.2\.0\//g,"/");
  res.setHeader("Content-Type",p.endsWith(".html")?"text/html":p.endsWith(".js")?"text/javascript":p.endsWith(".mp3")?"audio/mpeg":"text/plain");
  res.end(body);
 }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const profile=await mkdtemp(join(tmpdir(),"ptg-editorial-"));
try{
 const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1","--user-data-dir="+profile,"--dump-dom","--virtual-time-budget=12000","http://127.0.0.1:"+server.address().port+"/"],{windowsHide:true});
 let dom="";child.stdout.on("data",chunk=>dom+=chunk);
 const code=await new Promise((resolve,reject)=>{child.on("error",reject);child.on("close",resolve);});
 if(code!==0||!dom.includes('data-result="PASS"'))throw Error(dom.match(/data-result="[^"]+/)?.[0]??"Browser did not finish the radio CRUD test");
 console.log("Admin radio editor: built-in rename/track edit/remove, MP3 upload, custom station delete, and catalog isolation passed.");
}finally{server.close();await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200}).catch(()=>{});}
