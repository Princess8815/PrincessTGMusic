import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import {spawn} from 'node:child_process';
import assert from 'node:assert/strict'; import {pathToFileURL} from "node:url";
import {encodeSoloFile} from "../script/axolotl-civilisation-solo-files.mjs";
import {freshCampaign} from "../script/axolotl-civilisation-solo-campaign.mjs";
const pause=(ms=100)=>new Promise(r=>setTimeout(r,ms));
const root=process.cwd(), dir=fs.mkdtempSync(path.join(os.tmpdir(),"civ-radio-test-"));
const main='/pages/axolotl-civilisation-city.html';
const seed={economyVersion:17,city:{plan:{hall:15,roads:[7]},base:{townHall:1,tavern:1}},resources:{wood:100,stone:100,food:100,iron:100,gold:90},buildings:{tavern:1},population:0};
const {verifiedWithStorage,verifiedRankWithStorage}=await import(pathToFileURL(path.join(root,"workers/cd-store/civilisation-verified.mjs")));
const {civilisationWithStorage}=await import(pathToFileURL(path.join(root,'workers/cd-store/civilisation.mjs')));
let serverClock=1_800_000_000_000, serial=0, dropBuildReply=false, verifiedReads=0, holdVerifiedRead=null,lastVerifiedReadCampaign=null;const rootPath="projects/test/databases/(default)/documents", database=new Map();
for(const uid of ["alice","bob"])database.set("users/"+uid,{fields:{status:{stringValue:"active"}},updateTime:"account"});
const server=http.createServer(async(req,res)=>{
 const route=new URL(req.url,'http://localhost').pathname;
 if(route==="/__verified"){
  try{
   const bytes=[];for await(const chunk of req)bytes.push(chunk);
   const input=JSON.parse(Buffer.concat(bytes)),uid=input.idToken;
   if(input.action==="verified-read"){verifiedReads++;if(holdVerifiedRead)await holdVerifiedRead;}
   const handler=input.action==='buy-portable'?civilisationWithStorage:input.action.startsWith('verified-rank-')?verifiedRankWithStorage:verifiedWithStorage;
   const result=await handler({read:async p=>database.get(p)??null,root:rootPath,uid,input,clock:()=>serverClock,
    commit:async writes=>{
     for(const write of writes){
      const name=(write.verify??write.update.name).slice(rootPath.length+1),old=database.get(name),expected=write.currentDocument;
      if(expected.exists===false?old:old?.updateTime!==expected.updateTime)return false;
     }
     for(const write of writes)if(write.update)database.set(write.update.name.slice(rootPath.length+1),{fields:structuredClone(write.update.fields),updateTime:String(++serial)});
     return true;
    }});
   if(input.action==="verified-read")lastVerifiedReadCampaign=result.campaign;
   if(dropBuildReply&&input.command==="build"){dropBuildReply=false;return res.writeHead(503,{"Content-Type":"application/json"}).end(JSON.stringify({error:"Fixture lost the successful response"}));}
   return res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(result));
  }catch(e){return res.writeHead(e.status??500,{"Content-Type":"application/json"}).end(JSON.stringify({error:e.message}));}
 }
 if(route==="/__legacy-doc"){
   const path=new URL(req.url,"http://localhost").searchParams.get("key");
   const fields=database.get(path)?.fields;
   const row=fields?Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.stringValue??Number(v.integerValue)])):null;
   return res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(row));
 }
 if(route==="/script/firebase.js"||route.startsWith("/__mock/")){
   const scripts={
    "/script/firebase.js":"export const auth={get currentUser(){return {uid:localStorage.verifiedTestUid||\'alice\',emailVerified:true,isAnonymous:false,getIdToken:async()=>localStorage.verifiedTestUid||\'alice\'}}},db={},app={options:{projectId:'fixture'}},usingLocalFirebaseEmulators=false;",
    "/__mock/firebase-auth.js":"export function onIdTokenChanged(a,fn){fn({uid:localStorage.verifiedTestUid||'alice',emailVerified:true,isAnonymous:false,getIdToken:async()=>localStorage.verifiedTestUid||'alice'});} export const onAuthStateChanged=onIdTokenChanged;",
    "/__mock/firebase-firestore.js":"export const doc=(...x)=>x; export async function getDocFromServer(key){if(key.includes('civilisationSoloBackups')){const row=await (await fetch('/__legacy-doc?key='+encodeURIComponent(key.slice(1).join('/')))).json();return {exists:()=>!!row,data:()=>row};}return {exists:()=>true,data:()=>({balance:5000})};}",
   };
   return res.writeHead(200,{"Content-Type":"text/javascript"}).end(scripts[route]??"");
 }
 const filename=path.resolve(root,"."+route);
 if(!filename.startsWith(root+path.sep))return res.writeHead(403).end();
 try{
  const ext=path.extname(filename);const type={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml'}[ext]||'application/octet-stream';
  let body=fs.readFileSync(filename);
  if(filename.endsWith("axolotl-civilisation-rank-cutover.mjs"))body=body.toString().replace("NORMAL_SOLO_AUTHORITY=false","NORMAL_SOLO_AUTHORITY=true");
  if(filename.endsWith("axolotl-civilisation-firebase-session.mjs"))body=body.toString().replace("hostname=>[","hostname=>[\"127.0.0.1\",");
  if(filename.endsWith("axolotl-civilisation-verified-session.mjs"))body=body.toString().replace("https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation","/__verified");
  if(filename.endsWith('axolotl-civilisation-portable-shop.mjs'))body=body.toString().replace('https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation','/__verified');
  if(filename.endsWith('axolotl-civilisation-verified-rankings.mjs'))body=body.toString().replace('https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation','/__verified');
  if(filename.endsWith('axolotl-civilisation-verified.mjs'))body=body.toString().replaceAll('https://www.gstatic.com/firebasejs/13.2.0/','/__mock/').replace('https://princesstg-cd-store-live.transgirl1991.workers.dev/games/civilisation','/__verified');
  if(filename.endsWith('axolotl-civilisation.mjs')||filename.endsWith('axolotl-civilisation-launcher.mjs'))body=body.toString().replaceAll('https://www.gstatic.com/firebasejs/13.2.0/','/__mock/').replaceAll('"princesstg-creations.com","www.princesstg-creations.com"','"127.0.0.1"');
  if(ext==='.html'&&filename.endsWith('city.html')){
   body=body.toString().replace('<div id="auth-container"></div>','<div id="auth-container"><div class="auth-bar"><span>Welcome, Preview!</span><div class="auth-bar-actions"><button>Log Out</button></div></div></div>').replace('<head>', '<head><script>window.ts=Math.max(Date.now(), JSON.parse(localStorage.getItem("ptg:axolotl-civilisation:resources:v1:campaign")||"null")?.savedAt||0);Date.now=()=>window.ts; if(!sessionStorage.seed){localStorage.setItem("ptg:axolotl-civilisation:resources:v1:fresh-solo",JSON.stringify({...'+JSON.stringify(seed)+',lastTickAt:ts}));sessionStorage.seed="1";}</script><link rel="stylesheet" href="../styles/site-theme.css">');
  }
  res.writeHead(200,{'Content-Type':type}).end(body);
 }catch{res.writeHead(404).end();}
});
server.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--mute-audio','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
try {
 const dp=path.join(dir,'DevToolsActivePort');
 for(let i=0;i<70&&!fs.existsSync(dp);i++)await pause();
 const port=Number(fs.readFileSync(dp,'utf8').split(/\r?\n/)[0]);const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let id=0;const pending=new Map(), errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
 const c=async(method,params={})=>{const i=++id;const m=await new Promise(r=>{pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});if(m.error)throw Error(JSON.stringify(m.error));return m.result};
 const v=async(expression)=>{const m=await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(m.exceptionDetails)throw Error(JSON.stringify(m.exceptionDetails));return m.result.value;};
 const ready=async(check)=>{for(let i=0;i<40;i++){if(await v(check))return; await pause();}throw Error(check+JSON.stringify(errors)+JSON.stringify(await v('({focus:document.hasFocus(),active:document.activeElement?.outerHTML?.slice(0,180),radio:document.querySelector("#civ-radio-panel")?.hidden,pad:navigator.getGamepads()[0]?.mapping,controller:document.querySelector("#civilisation")?.hasAttribute("data-controller")})')));};
 await c('Runtime.enable');await c('Page.enable');await c('Network.enable');
 await c('Network.setBlockedURLs',{urls:['https://*','http://www.*']});
 await c('Emulation.setDeviceMetricsOverride',{width:1920,height:1000,deviceScaleFactor:1,mobile:false});

 const origin="http://127.0.0.1:"+server.address().port, title=origin+"/pages/axolotl-civilisation.html?solo=1", city=origin+main+"?server=solo";
 await c("Page.addScriptToEvaluateOnNewDocument",{source:`window.showSaveFilePicker=async options=>({name:options.suggestedName,createWritable:async()=>({write:async text=>sessionStorage.setItem("file-contents",text),close:async()=>{}})});`});
 const click=s=>v('document.querySelector('+JSON.stringify(s)+').click()');



 await c("Page.addScriptToEvaluateOnNewDocument",{source:'try{sessionStorage.seed="1"}catch{}'});




 const q=s=>"document.querySelector("+JSON.stringify(s)+")";
 const icon='[data-civ-radio]', panel='#civ-radio-panel';
 const clickScreen=async(sel)=>{
   let rect=await v('(()=>{const p='+q(sel)+';p.scrollIntoView({block:"center"});const r=p.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,w:r.width,h:r.height,hit:document.elementFromPoint(x,y)?.outerHTML?.slice(0,300),owner:p.contains(document.elementFromPoint(x,y))}})()');
   console.log('click hit',sel,rect);assert.ok(rect.w>0&&rect.h>0&&rect.owner,JSON.stringify(rect));
   await c('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x:rect.x,y:rect.y});
   await c('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x:rect.x,y:rect.y});
 };
 await c('Page.navigate',{url:title});await ready(q('[data-solo-title-status]')+".textContent.includes('No Solo game in your Firebase account')&&!"+q('[data-solo-new] button[type=submit]')+'.disabled');
 await v(q('[data-solo-difficulty]')+".value='peaceful'");await click('[data-solo-new] button[type=submit]');
 await ready(q('[data-plan-cell]')+'&&!'+q('#civilisation')+'.hidden');await pause(1000);
 console.log('radio initial',await v('JSON.stringify({hidden:'+q(panel)+'.hidden,expanded:'+q(icon)+'.getAttribute("aria-expanded"),mode:document.body.className})'));
 const revision=JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).revision;
 await clickScreen(icon);await ready('!'+q(panel)+'.hidden');await ready(q('[data-radio-station]')+'.options.length>=2');
 const ids=await v('Array.from('+q('[data-radio-station]')+'.options).map(o=>o.value)');assert.ok(ids.includes("lobster-party"));assert.ok(!ids.includes("starlight-radio"));
 await clickScreen(icon);await ready(q(panel)+'.hidden');
 // Actual gamepad input reaches the nonmodal radio, navigates stations and transport, then closes.
 await c('Emulation.setFocusEmulationEnabled',{enabled:true});
 await v(`window.radioPad={id:'QA Xbox',mapping:'standard',index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[radioPad]});window.dispatchEvent(new Event('gamepadconnected'));document.querySelector('[data-civ-radio]').focus();`);
 await pause(250);
 async function tap(button,condition){await v('radioPad.buttons['+button+'].pressed=true;radioPad.buttons['+button+'].value=1');await ready(condition);await v('radioPad.buttons['+button+'].pressed=false;radioPad.buttons['+button+'].value=0');await pause(180);}
 await tap(0,'!'+q(panel)+'.hidden&&document.activeElement==='+q('[data-radio-station]'));
 const initial=await v(q('[data-radio-station]')+'.value');
 await tap(15,q('[data-radio-station]')+'.value!=='+JSON.stringify(initial));
 await tap(13,'document.activeElement==='+q('[data-radio-toggle]'));
 await tap(0,q('[data-radio-toggle]')+".textContent==='Pause'");
 await tap(0,q('[data-radio-toggle]')+".textContent==='Play'");
 await tap(13,'document.activeElement==='+q('[data-radio-close]'));
 await tap(13,'document.activeElement==='+q('[data-radio-volume]'));
 const volume=Number(await v(q('[data-radio-volume]')+'.value'));await tap(15,'Number('+q('[data-radio-volume]')+'.value)>'+volume);
 await tap(1,q(panel)+'.hidden&&document.activeElement==='+q(icon));
 assert.equal(JSON.parse(database.get("civilisationVerified/alice").fields.payload.stringValue).revision,revision,'radio does not issue any city command');
 await c('Emulation.setDeviceMetricsOverride',{width:390,height:780,deviceScaleFactor:1,mobile:true});await c('Emulation.setTouchEmulationEnabled',{enabled:true});
 async function touch(sel){const point=await v('(()=>{const p='+q(sel)+';p.scrollIntoView({block:"center"});const r=p.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await touch(icon);await ready('!'+q(panel)+'.hidden');await touch('[data-radio-close]');await ready(q(panel)+'.hidden');
 assert.deepEqual(errors,[]);console.log('Verified Solo: real desktop click, controller station selection/play/pause/volume/B, phone touch open/close, real station catalog and unchanged campaign revision passed. External audio/Firestore calls disabled in this isolated test.');
}finally{ws?.close();chrome.kill();server.close();}
