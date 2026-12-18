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
const html=read("rpg/index.html"),home=read("rpg/script/home.js");
const button=html.match(/<button[^>]+id="play-button"[^>]*>Play Now<\/button>/)?.[0],note=html.match(/<p[^>]+id="rpg-play-status"[^>]*><\/p>/)?.[0];
const bootstrap=html.match(/<script src="(script\/play-intent\.js[^"]*)"><\/script>/)?.[0];
assert(button&&note&&bootstrap,"the real title menu uses the early click listener");
const hookup=home.match(/if\(typeof window\.rpgPlayReady==="function"\)[\s\S]*?addEventListener\("click",playNow\);/)?.[0];
assert(hookup&&home.includes("const playNow=()=>roster.open({auto:true})"),"only the real roster launch function is dispatched");
const script=read("rpg/script/play-intent.js"),results={};
function fixture(type){return `<!doctype html><meta charset="utf-8">${bootstrap}
${button}${note}<output id="result">pending</output><script>
 const button=document.getElementById("play-button"),result=document.getElementById("result"),type=${JSON.stringify(type)};let starts=0;
 const playNow=()=>starts++;
 try{
   if(type==="failed"){
    const module=document.createElement("script");module.id="rpg-home-module";document.body.append(module);module.dispatchEvent(new Event("error"));
    if(button.textContent!=="Retry Play"||!document.querySelector("#rpg-play-status").textContent.includes("couldn’t load"))throw Error("failure feedback missing");
    result.textContent="RETRY_VISIBLE";
   }else{
    if(type==="early"){
     button.click();button.click();
     if(button.textContent!=="Starting…"||button.getAttribute("aria-busy")!=="true"||starts!==0)throw Error("early request not queued");
    }
    setTimeout(()=>{try{
     ${hookup}
     if(type==="late")button.click();
     if(starts!==1||button.textContent!=="Play Now"||button.hasAttribute("aria-busy"))throw Error("expected one launch, got "+starts);
     result.textContent="ONE_LAUNCH";
    }catch(e){result.textContent=e.message;}},240);
   }
 }catch(e){result.textContent=e.message;}
</script>`;}
const server=createServer((req,res)=>{
 if(req.url.startsWith("/script/play-intent.js")){res.writeHead(200,{"Content-Type":"text/javascript"});res.end(script);return;}
 const type=req.url.slice(1);
 if(!["early","late","failed"].includes(type)){res.writeHead(404).end();return;}
 res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(fixture(type));
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const prefix=join(tmpdir(),"rpg-play-intent-test-"),profile=mkdtempSync(prefix);
try{
 for(const type of ["early","late","failed"]){
  const args=["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--dump-dom","--virtual-time-budget=1800","http://127.0.0.1:"+server.address().port+"/"+type];
  const {stdout}=await promisify(execFile)(chrome,args,{windowsHide:true,timeout:22000,maxBuffer:2*1024*1024});
  results[type]=stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1];
 }
 assert.deepEqual(results,{early:"ONE_LAUNCH",late:"ONE_LAUNCH",failed:"RETRY_VISIBLE"});
 console.log("Chrome: early click queued, extra early click ignored, normal click starts once, boot error offers Retry.");
}finally{server.close();try{if(profile.startsWith(prefix)&&profile!==prefix)rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
