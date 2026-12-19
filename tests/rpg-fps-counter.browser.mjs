import assert from "node:assert/strict";
import {execFile,execFileSync} from "node:child_process";
import {existsSync,readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {promisify} from "node:util";
const chrome=process.env.RPG_TEST_CHROME??["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Google/Chrome/Application/chrome.exe","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Set RPG_TEST_CHROME to Chrome's path.");
const read=p=>process.env.RPG_TEST_REF?execFileSync("git",["show",process.env.RPG_TEST_REF+":"+p],{encoding:"utf8",maxBuffer:1e7}):readFileSync(p,"utf8");
const html=read("rpg/index.html"),control=html.match(/<label><input[^>]*id="rpg-show-fps"[^>]*> Show FPS counter<\/label>/)?.[0],hud=html.match(/<span id="rpg-fps-counter"[^>]*>[^<]*<\/span>/)?.[0];
assert(control&&hud,"the game contains the graphics toggle and HUD counter");
const page=`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/game.css"><header class="game-hud"><div class="game-hud-left">${hud}</div></header><dialog id="options">${control}</dialog><output id="result">pending</output>
<script type="module">
import {mountFpsCounter} from "/fps.js";
const toggle=document.getElementById("rpg-show-fps"),hud=document.getElementById("rpg-fps-counter"),result=document.getElementById("result");
try {
 const stored=sessionStorage.getItem("fps-reloaded"),counter=mountFpsCounter(toggle,hud);
 if(!stored){
  counter.sample(61);if(!toggle.checked||getComputedStyle(hud).display==="none"||hud.textContent!=="61 FPS")throw Error("not visible by default");
  document.getElementById("options").showModal();toggle.click();
  if(getComputedStyle(hud).display!=="none")throw Error("toggle did not hide the HUD");
  sessionStorage.setItem("fps-reloaded","yes");location.reload();
 }else{
  if(toggle.checked||!hud.hidden)throw Error("off did not persist");
  document.getElementById("options").showModal();toggle.click();counter.sample(47);
  if(hud.hidden||getComputedStyle(hud).display==="none"||hud.textContent!=="47 FPS")throw Error("could not turn back on");
  result.textContent="FPS_TOGGLE_OK";
 }
}catch(e){result.textContent=e.message;}
</script>`;
const files={"/game.css":[read("rpg/styles/game.css"),"text/css"],"/fps.js":[read("rpg/script/fps-counter.js"),"text/javascript"]};
const server=createServer((req,res)=>{const entry=req.url==="/"?[page,"text/html"]:files[req.url];if(!entry){res.writeHead(404).end();return;}res.writeHead(200,{"Content-Type":entry[1]+"; charset=utf-8"});res.end(entry[0]);});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const prefix=join(tmpdir(),"rpg-fps-test-"),profile=mkdtempSync(prefix);
try{
 const args=["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--dump-dom","--virtual-time-budget=2000","http://127.0.0.1:"+server.address().port];
 const {stdout}=await promisify(execFile)(chrome,args,{windowsHide:true,timeout:27000,maxBuffer:2*1024*1024});
 assert.equal(stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1],"FPS_TOGGLE_OK");
 console.log("Chrome verified FPS starts on, toggles off, stays off after reload, and toggles back on.");
}finally{server.close();try{if(profile.startsWith(prefix)&&profile!==prefix)rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
