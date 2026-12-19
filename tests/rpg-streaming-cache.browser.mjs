import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {existsSync,readFileSync,mkdtempSync,rmSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join,resolve,sep,extname} from "node:path";
import {promisify} from "node:util";
const chrome=process.env.RPG_TEST_CHROME??["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Google/Chrome/Application/chrome.exe","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Set RPG_TEST_CHROME to a local Chrome executable.");
const root=process.cwd();
const page=`<!doctype html><meta charset="utf-8"><div><canvas></canvas></div><output id="result">pending</output><script type="module">
import * as T from "/rpg/vendor/three/three.module.min.js";
import {ThreeWorld} from "/rpg/script/world-view-3d.js";
const result=document.getElementById("result");
try{
 const farm=await fetch("/rpg/json/maps/farm.json").then(r=>r.json()),w={...farm,id:"outside",items:{},objects:[],portals:[],farmPlots:{},enemies:[],interiors:{},furniture:[],assetPaths:new Map(),tiles:farm.tiles};
 const p={x:(farm.houseReturn.x-4+.5)*farm.tileSize,y:(farm.houseReturn.y-4+.5)*farm.tileSize,facing:"up",skills:{},stats:{health:10,maxHealth:10},equipment:{item:()=>null,get:()=>null},character:{}};
 const view=new ThreeWorld(T,document.querySelector("canvas"),()=>{},${process.env.RPG_STREAMING_MOBILE==="1"});view.worldSource=()=>w;
 const metrics={legs:[]},x=p.x,z=p.y;
 let terrain=0,scenery=0;
 for(const [name,bump] of [["buildTerrainChunk",()=>terrain++],["buildTiles",()=>scenery++]]){const original=view[name];view[name]=function(...args){bump();return original.apply(this,args);};}
 for(const distance of [0,8,0,8,0]){
   p.x=x+distance*farm.tileSize;p.y=z;
   terrain=0;scenery=0;let peak=0,frames=0;
   do {
    const old=terrain;
    const time=10+metrics.legs.length+frames/60;
    view.draw(w,p,time,{minutes:965,condition:"Cloudy"},time*1000,"first",-.35,-.05,480,270,1,"balanced");
    peak=Math.max(peak,terrain-old);frames++;
   }while(view.terrainPending?.length&&frames<36);
   metrics.legs.push({terrain,scenery,peak,frames,triangles:view.renderer.info.render.triangles,draws:view.renderer.info.render.calls});
 }
 if(metrics.legs.some(l=>!l.triangles))throw Error("No terrain rendered");
 result.dataset.metrics=JSON.stringify(metrics);result.textContent="FARM_DRAW_OK";view.dispose();
}catch(e){result.textContent="FAIL: "+e.stack;}
</script>`;
const server=createServer((req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1"),rel=url.pathname.slice(1);
 if(!rel){res.writeHead(200,{"Content-Type":"text/html"});res.end(page);return;}
 const abs=resolve(root,rel);
 if(!/^(rpg|script|shared|js)\//.test(rel)||!abs.startsWith(root+sep)){res.writeHead(404).end();return;}
 try{
  if(!statSync(abs).isFile())throw Error("not file");
  const baseline=process.env.RPG_STREAMING_BASELINE;
  const content=baseline&&rel==="rpg/script/world-view-3d.js"?readFileSync(baseline):readFileSync(abs);
  res.writeHead(200,{"Content-Type":extname(abs)===".json"?"application/json":/\.m?js$/.test(abs)?"text/javascript":"application/octet-stream"});res.end(content);
 }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const prefix=join(tmpdir(),"rpg-farm-3d-"),profile=mkdtempSync(prefix);
try{
 const {stdout}=await promisify(execFile)(chrome,["--headless=new","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-networking","--no-first-run","--user-data-dir="+profile,"--dump-dom","--virtual-time-budget=12000","http://127.0.0.1:"+server.address().port],{windowsHide:true,timeout:45000,maxBuffer:4*1024*1024});
 const out=stdout.match(/<output id="result"([^>]*)>([\s\S]*?)<\/output>/);
 assert.equal(out?.[2],"FARM_DRAW_OK");
 const metrics=JSON.parse(out[1].match(/data-metrics="([^"]*)"/)[1].replaceAll("&quot;",'"'));
 if(!process.env.RPG_STREAMING_BASELINE){
  const mobile=process.env.RPG_STREAMING_MOBILE==="1";
  assert.ok(metrics.legs[0].peak<=(mobile?4:8));assert.ok(metrics.legs[1].peak<=(mobile?2:3));
  assert.ok(metrics.legs.slice(2).every(l=>l.terrain===0&&l.scenery===0));
 }
 console.log(JSON.stringify(metrics));
}finally{server.close();try{if(profile.startsWith(prefix)&&profile!==prefix)rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
