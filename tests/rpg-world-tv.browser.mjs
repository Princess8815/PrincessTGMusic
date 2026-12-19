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
const files=["tv-world-screen","tv-room-broadcast","tv-sets","tv-guide","tv-youtube","tv-comedy","tv-comedy-director","tv-comedy-lineup","tv-be-amazed","tv-princesstg","tv-uriah","tv-pokemon","central-world-clock","crop-timing"];
const map=new Map(files.map(p=>["/rpg/script/"+p+".js",read("rpg/script/"+p+".js")]));
map.set("/rpg/script/central-world-clock.js","export const worldTimestamp=()=>Math.floor(1900000000000/86400000)*86400000+240000;export const syncCentralClock=async()=>{};export const centralCivilMinute=ms=>Math.floor(ms/60000);");
map.set("/rpg/script/tv-youtube.js","export const tvEmbedUrl=()=>\"about:blank\";export const watchYouTubeFrame=()=>()=>{};export const tvReplacementIds=()=>[];");
const css=read("rpg/styles/television.css");
const fixture=`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/rpg/styles/television.css"><main id="host"></main><output id="result">pending</output><script type="module">
import {WorldTVScreen} from "/rpg/script/tv-world-screen.js";
import {mountRoomBroadcast} from "/rpg/script/tv-room-broadcast.js";
const host=document.querySelector("#host"),out=document.querySelector("#result"),stage=new WorldTVScreen(host,{load:async()=>({mountRoomBroadcast})});
const w={id:"outside"},set={id:"abc",kind:"bargain_tv",x:1,y:2},settings={"owned:abc":{on:true,channel:5}};
const pose={set,transform:"matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,20,20,0,1)",full:false};
try{
 stage.draw(w,settings,pose);await Promise.resolve();await Promise.resolve();
 const node=host.querySelector(".rpg-world-tv-picture"),scene=node?.querySelector(".tv-comedy>svg");
 if(!scene||getComputedStyle(node).position!=="absolute")throw Error("missing projected picture or artwork");
 if(node.querySelector("audio")?.getAttribute("src"))throw Error("ambient sitcom unnecessarily loads audio");
 stage.draw(w,settings,{...pose,transform:pose.transform.replace(",20,20,",",30,40,")});
 if(host.firstElementChild!==node||node.style.transform.indexOf("30")<0)throw Error("moving the camera reloaded the broadcast");
 stage.draw(w,settings,null);if(host.children.length)throw Error("picture stays alive out of range");
 settings["owned:abc"].on=false;stage.draw(w,settings,pose);if(host.children.length)throw Error("powered-off TV presents an overlay");
 const small=document.createElement("div");host.append(small);const news=mountRoomBroadcast(small,1,false);
 if(small.querySelector("iframe")||!small.querySelector(".rpg-tv-bumper"))throw Error("small glass starts a hidden video");
 news.resize(true);if(small.querySelectorAll("iframe").length!==1)throw Error("close glass does not create the broadcast player");
 news.resize(false);if(small.querySelector("iframe"))throw Error("small glass retained the player");
 news.dispose();stage.dispose();out.textContent="IN_ROOM_TV_OK";
}catch(e){out.textContent=e.message;}
</script>`;
const server=createServer((req,res)=>{
 const p=new URL(req.url,"http://localhost").pathname;
 if(p==="/"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(fixture);}
 else if(p==="/rpg/styles/television.css"){res.writeHead(200,{"Content-Type":"text/css"});res.end(css);}
 else if(map.has(p)){res.writeHead(200,{"Content-Type":"text/javascript; charset=utf-8"});res.end(map.get(p));}
 else res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const prefix=join(tmpdir(),"rpg-room-tv-test-"),profile=mkdtempSync(prefix);
try{
 const {stdout}=await promisify(execFile)(chrome,["--headless=new","--disable-gpu","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--dump-dom","--virtual-time-budget=2500","http://127.0.0.1:"+server.address().port],{windowsHide:true,timeout:28000,maxBuffer:2e6});
 assert.equal(stdout.match(/<output id="result">([^<]*)<\/output>/)?.[1],"IN_ROOM_TV_OK");
 console.log("Chrome: room broadcast follows the screen, does not request distant video/audio, and cleans up when changed or off-screen.");
}finally{server.close();try{if(profile.startsWith(prefix)&&profile!==prefix)rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
