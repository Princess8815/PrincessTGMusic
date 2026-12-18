import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {existsSync} from "node:fs";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {join,resolve,sep} from "node:path";
import {tmpdir} from "node:os";
const chromePath=process.env.CHROME_PATH??["C:/Program Files/Google/Chrome/Application/chrome.exe","/usr/bin/google-chrome","/usr/bin/chromium"].find(existsSync);
if(!chromePath)throw Error("Chrome required for this browser test");
const profile=await mkdtemp(join(tmpdir(),"ptg-retro-pc-"));
const root=resolve(".");
const page=`<!doctype html><main id="app"></main><script type="module">
try{
 const {mountRetroComputerRpg,RETRO_SAVE_KEY}=await import("/rpg/script/retro-computer-rpg.js");
 const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const gamepad={connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
 Object.defineProperty(navigator,"getGamepads",{value:()=>[gamepad]});
 const app=document.querySelector("#app");
 let finish=false,clean=mountRetroComputerRpg(app,{onExit:()=>{finish=true;clean();}});
 await sleep(400);
 const canvas=app.querySelector("canvas");
 assert(canvas.width>150&&canvas.height>90,"Canvas not visible");
 const rgb=canvas.getContext("2d").getImageData(canvas.width/2,canvas.height/2,1,1).data;
 assert(rgb[3]===255&&rgb[0]+rgb[1]+rgb[2]>125,"Original graphics not drawn");
 window.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",code:"ArrowLeft"}));
 window.dispatchEvent(new KeyboardEvent("keyup",{key:"ArrowLeft",code:"ArrowLeft"}));
 await sleep(120);
 gamepad.buttons[13].pressed=true;await sleep(90);gamepad.buttons[13].pressed=false;
 await sleep(950);
 const data=JSON.parse(localStorage.getItem(RETRO_SAVE_KEY));
 assert(data.x===8&&data.y===12,"Keyboard/D-pad moves not saved: "+JSON.stringify(data));
 assert(app.textContent.includes("Willowfin Village"),"Retro HUD missing");
 gamepad.buttons[1].pressed=true;await sleep(120);gamepad.buttons[1].pressed=false;
 assert(finish&&!app.querySelector("canvas"),"Controller Back did not clean up");
 clean=mountRetroComputerRpg(app);await sleep(120);clean();
 const saved=JSON.parse(localStorage.getItem(RETRO_SAVE_KEY));
 assert(saved.x===8&&saved.y===12,"Lost game progress on reopening");
 document.body.dataset.result="PASS";
}catch(e){document.body.dataset.result="FAIL "+e.message;}
</script>`;
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,"http://localhost").pathname;
  if(path==="/"){res.setHeader("Content-Type","text/html; charset=utf-8");res.end(page);return;}
  const file=resolve(root,"."+decodeURIComponent(path));if(!file.startsWith(root+sep))throw Error("bad path");
  res.setHeader("Content-Type","text/javascript; charset=utf-8");
  res.end(await readFile(file));
 }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const url="http://127.0.0.1:"+server.address().port;
const chrome=spawn(chromePath,["--headless=new","--disable-gpu","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,url],{windowsHide:true});
try{
 let port;
 for(let i=0;i<50&&!port;i++){try{port=(await readFile(join(profile,"DevToolsActivePort"),"utf8")).trim().split(/\r?\n/)[0];}catch{await new Promise(r=>setTimeout(r,150));}}
 if(!port)throw Error("Chrome did not start");
 let tab;
 for(let i=0;i<24&&!tab;i++){const tabs=await fetch("http://127.0.0.1:"+port+"/json/list").then(r=>r.json());tab=tabs.find(t=>t.url.startsWith(url));if(!tab)await new Promise(r=>setTimeout(r,150));}
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true});});
 let result;
 for(let i=1;i<=100&&!result;i++){
  result=await new Promise(r=>{const f=e=>{const v=JSON.parse(e.data);if(v.id===i){ws.removeEventListener("message",f);r(v.result?.result?.value);}};ws.addEventListener("message",f);ws.send(JSON.stringify({id:i,method:"Runtime.evaluate",params:{expression:"document.body?.dataset.result",returnByValue:true}}));});
  if(!result)await new Promise(r=>setTimeout(r,200));
 }
 ws.close();
 if(result!=="PASS")throw Error(result??"Browser test timed out");
 console.log("PASS: Original Canvas terrain, keyboard + controller input, Back/cleanup, and independent save restore.");
}finally{
 if(chrome.exitCode===null){chrome.kill();await new Promise(r=>chrome.once("close",r));}
 server.close();
 if(resolve(profile).startsWith(resolve(tmpdir())+sep+"ptg-retro-pc-"))await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200}).catch(()=>{});
}
