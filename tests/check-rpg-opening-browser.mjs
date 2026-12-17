// Opt-in smoke test: node tests/check-rpg-opening-browser.mjs
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {existsSync,createReadStream} from "node:fs";
import {mkdtemp,readFile,stat} from "node:fs/promises";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {extname,join,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {setTimeout as sleep} from "node:timers/promises";
const chrome=process.env.RPG_TEST_CHROME??[
 "C:/Program Files/Google/Chrome/Application/chrome.exe",
 "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"
].find(existsSync);
if(!chrome)throw new Error("Set RPG_TEST_CHROME to a local Chrome executable.");
const root=fileURLToPath(new URL("..",import.meta.url)).replace(/[\\/]+$/,"");
const profile=await mkdtemp(join(tmpdir(),"ptg-opening-chrome-"));
const fixture=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/rpg/styles/home.css"><link rel="stylesheet" href="/rpg/styles/game.css"><link rel="stylesheet" href="/rpg/styles/mobile.css"><link rel="stylesheet" href="/rpg/styles/willowfin-tutorial.css"><main id="screen" class="game-screen"><canvas tabindex="0"></canvas></main>
<script type="module">
import {WillowfinTutorial,TUTORIAL_ID} from "/rpg/script/willowfin-tutorial.js";
import {GamepadControls,BUTTON} from "/rpg/script/gamepad-controls.js";
const g={screen:document.querySelector("main"),canvas:document.querySelector("canvas"),clearKeys(){},desktopMouse:{release(){}},
 active:true,mobile:{inputKind:"xbox"},featureState:{[TUTORIAL_ID]:{}},audio:{setNarrationActive(){}}};
const tutorial=new WillowfinTutorial(g);g.tutorial=tutorial;
tutorial.openStartup=()=>{window.finished=(window.finished??0)+1;};
window.pad=(a,b=false,start=false)=>{const down=Array(16).fill(false);
 down[BUTTON.a]=a;down[BUTTON.b]=b;down[BUTTON.start]=start;
 GamepadControls.prototype.update.call({game:g,status:{},help:{},labels:()=>({}),clearFocus(){},keys:{clear(){}}},
 performance.now(),.016,i=>down[i],down,0,0,0,0);};
window.tutorial=tutorial;tutorial.video();
</script>`;
const server=createServer(async(req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
 if(pathname==="/"){res.setHeader("Content-Type","text/html");res.end(fixture);return;}
 if(pathname==="/favicon.ico"){res.writeHead(204).end();return;}
 const file=resolve(root,"."+pathname);
 if(!/^\/(rpg|script|js|shared)\//.test(pathname)||!file.startsWith(root+sep)){if(pathname!=="/favicon.ico")console.error("Fixture path rejected:",pathname);res.writeHead(404).end();return;}
 try{
  const size=(await stat(file)).size,mime={".css":"text/css",".js":"text/javascript",".mjs":"text/javascript",".mp4":"video/mp4"}[extname(file)]??"application/octet-stream";
  res.setHeader("Content-Type",mime);
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  if(range){let start=Number(range[1]),end=range[2]?Math.min(size-1,Number(range[2])):size-1;
   if(end<start){res.writeHead(416,{"Content-Range":`bytes */${size}`}).end();return;}
   res.writeHead(206,{"Content-Range":`bytes ${start}-${end}/${size}`,"Content-Length":end-start+1,"Accept-Ranges":"bytes"});
   const s=createReadStream(file,{start,end});res.on("close",()=>s.destroy());s.pipe(res);return;
  }
  res.setHeader("Content-Length",size);const s=createReadStream(file);res.on("close",()=>s.destroy());s.pipe(res);
 }catch(e){console.error('Fixture request failed:',pathname,e.code);res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const local="http://127.0.0.1:"+server.address().port;
const child=spawn(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--autoplay-policy=no-user-gesture-required",
 "--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{windowsHide:true,stdio:"ignore"});
let socket;
async function waitFor(fn,label){for(let i=0;i<150;i++){try{const value=await fn();if(value)return value;}catch{}await sleep(65);}throw new Error(label);}
try{
 const port=(await waitFor(()=>readFile(join(profile,"DevToolsActivePort"),"utf8"),"Chrome debug port unavailable")).split(/\r?\n/)[0];
 const pages=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
 socket=new WebSocket(pages.find(p=>p.type==="page").webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
 const pending=new Map();let id=0;
 socket.addEventListener("message",({data})=>{const m=JSON.parse(data);if(m.method==="Log.entryAdded"&&m.params.entry.level==="error")console.error(m.params.entry.text);if(m.method==="Runtime.exceptionThrown")console.error(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);const cb=pending.get(m.id);
  if(cb){pending.delete(m.id);m.error?cb.reject(new Error(m.error.message)):cb.resolve(m.result);}
 });
 const send=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{
  const r=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);
  return r.result.value;
 };
 const size=(width,height,mobile)=>send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile,screenWidth:width,screenHeight:height});
 const visit=async()=>{
  await send("Page.navigate",{url:local});
  try{await waitFor(()=>evaluate("Boolean(window.tutorial && document.querySelector('video')?.currentTime>0)"),"Actual MP4 did not start");}
  catch(e){console.error(await evaluate("JSON.stringify({focused:document.hasFocus(),title:document.title,root:document.body.innerHTML.slice(0,560),video:document.querySelector('video')?.error?.message})"));throw e;}
 };
 const checkLayout=async(width,height)=>{
  const bounds=await evaluate(`(()=>{const d=document.querySelector("dialog"),v=d.querySelector("video"),r=d.getBoundingClientRect(),m=v.getBoundingClientRect();
   return [r.x,r.y,r.width,r.height,m.width,m.height,d.querySelectorAll("button").length,v.controls,d.querySelector(".willow-opening-hold").textContent.trim()]})()`);
  assert.deepEqual(bounds,[0,0,width,height,width,height,0,false,"Hold A to skip"]);
 };
 await send("Log.enable");await send("Runtime.enable");await send("Page.bringToFront");
 await size(1280,720,false);await visit();await checkLayout(1280,720);
 await evaluate("pad(true, true, true)");await sleep(1100);
 assert.equal(await evaluate("window.finished??0"),0,"A already held on entry must be released first.");
 await evaluate("pad(false, true, true); pad(true, true, true)");await sleep(450);await evaluate("pad(false)");
 assert.equal(await evaluate("window.finished??0"),0,"a short hold or another controller button skipped");
 await evaluate("pad(true)");await sleep(1120);
 assert.equal(await evaluate("window.finished"),1,"one continuous second did not advance");
 assert.equal(await evaluate("document.querySelector('dialog').open"),false);
 await size(390,844,true);await visit();await checkLayout(390,844);
 await send("Input.dispatchKeyEvent",{type:"keyDown",code:"KeyA",key:"a",windowsVirtualKeyCode:65});await sleep(500);
 await send("Input.dispatchKeyEvent",{type:"keyUp",code:"KeyA",key:"a",windowsVirtualKeyCode:65});
 assert.equal(await evaluate("window.finished??0"),0,"a short keyboard press skipped");
 await send("Input.dispatchKeyEvent",{type:"keyDown",code:"KeyA",key:"a",windowsVirtualKeyCode:65});await sleep(1120);
 await send("Input.dispatchKeyEvent",{type:"keyUp",code:"KeyA",key:"a",windowsVirtualKeyCode:65});
 assert.equal(await evaluate("window.finished"),1,"keyboard A hold did not advance");
 await send("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:1});await visit();
 await evaluate('document.body.classList.add("touch-rpg");tutorial.game.mobile.inputKind="touch"');
 await waitFor(()=>evaluate('document.querySelector(".willow-opening-hold").textContent.trim()==="Hold here to skip"'),"Touch hint did not update");
 const point=await evaluate('(()=>{const r=document.querySelector(".willow-opening-hold").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
 await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});await sleep(400);
 await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 assert.equal(await evaluate("window.finished??0"),0,"a short touch skipped");
 await send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[point]});await sleep(1120);
 await send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
 assert.equal(await evaluate("window.finished"),1,"a one-second touch did not skip");
 await visit();
 await evaluate("(()=>{const v=document.querySelector('video');v.currentTime=v.duration-.25;})()");
 await waitFor(()=>evaluate("window.finished===1"),"Video's natural end did not advance");
 console.log("Opening browser checks passed: desktop and phone viewport, real MP4 autoplay, one-second gamepad, keyboard and touch holds, other buttons ignored, natural ending.");
}finally{
 socket?.close();child.kill();server.closeAllConnections();server.close();
}
