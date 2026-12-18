import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {existsSync,readFileSync,mkdtempSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {promisify} from "node:util";
const chrome=process.env.RPG_TEST_CHROME??["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Google/Chrome/Application/chrome.exe","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw new Error("Set RPG_TEST_CHROME to Chrome's path.");
const fixture=`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/rpg/styles/television.css">
<style>body{margin:0;background:#131f31;color:#fff}main{position:relative;width:700px;height:420px;margin:6px auto}output{display:block;text-align:center}</style>
<div id="rpg-tv-dialog"><output id="result">Pending</output></div><script type="module">
import {mountComedy,COMEDY_EPISODES} from "/rpg/script/tv-comedy.js";
const samples=[[0,237,"sign"],[1,214,"printer"],[2,1665,"train"]], timers=[];
try{for(const [index,t,action] of samples){
 const stage=document.createElement("main");document.querySelector("#rpg-tv-dialog").append(stage);mountComedy(stage,COMEDY_EPISODES[index],t);
 const shot=stage.querySelector("[data-sitcom-action]"), prop=shot?.querySelector("g[stroke]");
 if(!shot||shot.getAttribute("data-sitcom-action")!==action||!prop?.children.length)throw Error(action+" art missing");
 if(prop.firstElementChild.namespaceURI!=="http://www.w3.org/2000/svg")throw Error("Invalid SVG prop");
 const original=prop.getAttribute("transform"),actor=stage.querySelector(".tv-comedy-actor");
 const oldActor=actor.getAttribute("transform");
 timers.push(new Promise((resolve,reject)=>setTimeout(()=>{
  if(prop.getAttribute("transform")===original||actor.getAttribute("transform")===oldActor)
   reject(Error("No motion in "+action));else resolve();
 },320)));
}
await Promise.all(timers);
document.getElementById("result").textContent="CHANNEL5_ACTION_OK";
}catch(e){document.getElementById("result").textContent="Fail: "+e.message;}
</script>`;
const map=Object.fromEntries(["script/tv-comedy.js","script/tv-comedy-director.js","script/tv-comedy-lineup.js","styles/television.css"].map(s=>["/rpg/"+s,readFileSync(new URL("../rpg/"+s,import.meta.url))]));
const server=createServer((req,res)=>{
 if(req.url==="/"){res.setHeader("Content-Type","text/html; charset=utf-8");res.end(fixture);}
 else if(map[req.url]){res.setHeader("Content-Type",req.url.endsWith(".css")?"text/css":"text/javascript");res.end(map[req.url]);}
 else res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
try{
 const profile=mkdtempSync(join(tmpdir(),"gills-visuals-check-"));
 const args=["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--window-size=760,1320","--dump-dom","--virtual-time-budget=420","http://127.0.0.1:"+server.address().port];
 if(process.env.RPG_COMEDY_SCREENSHOT)args.splice(-1,0,"--screenshot="+process.env.RPG_COMEDY_SCREENSHOT);
 const {stdout}=await promisify(execFile)(chrome,args,{windowsHide:true,timeout:25000,maxBuffer:2*1024*1024});
 assert.equal(stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1],"CHANNEL5_ACTION_OK");
 console.log("Channel 5 SVG scenes and actor motion verified at three episode timestamps.");
}finally{server.close();}
