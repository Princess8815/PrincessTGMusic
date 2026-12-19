import assert from "node:assert/strict";
import {execFile,execFileSync} from "node:child_process";
import {existsSync,readFileSync,mkdtempSync,rmSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join,resolve,sep,extname} from "node:path";
import {promisify} from "node:util";
const chrome=process.env.RPG_TEST_CHROME??["C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Google/Chrome/Application/chrome.exe","/usr/bin/chromium"].find(existsSync);
if(!chrome)throw Error("Set RPG_TEST_CHROME to a local Chrome executable.");
const root=process.cwd(),benchFiles=new Set(["rpg/script/world-view-3d.js","rpg/script/render-budget.js","rpg/script/campfire-3d.js"]);
const page=`<!doctype html><meta charset="utf-8"><div><canvas></canvas></div><output id="result">pending</output><script type="module">
import * as T from "/rpg/vendor/three/three.module.min.js";
import {ThreeWorld} from "/rpg/script/world-view-3d.js";
const result=document.getElementById("result");
try{
 const farm=await fetch("/rpg/json/maps/farm.json").then(r=>r.json()),w={...farm,id:"outside",items:{},objects:[],portals:[],farmPlots:{},enemies:[],interiors:{},furniture:[],assetPaths:new Map(),tiles:farm.tiles};
 const p={x:(farm.houseReturn.x-4+.5)*farm.tileSize,y:(farm.houseReturn.y-4+.5)*farm.tileSize,facing:"up",skills:{},stats:{health:10,maxHealth:10},equipment:{item:()=>null,get:()=>null},character:{}};
 const view=new ThreeWorld(T,document.querySelector("canvas"),()=>{},false);view.worldSource=()=>w;
 const gl=view.renderer.getContext(),metrics={};
 for(const quality of ["balanced","low"]){
  for(let i=0;i<5;i++){
   const time=(quality==="balanced"?10:20)+i*.125;
   view.draw(w,p,time,{minutes:965,condition:"Cloudy"},time*1000,"first",-.35,-.05,600,340,1,quality);
   gl.finish();
  }
  let lights=0;view.scene.traverseVisible(o=>{if(o.isPointLight)lights++;});
  metrics[quality]={lights,triangles:view.renderer.info.render.triangles,draws:view.renderer.info.render.calls,terrain:view.terrainChunks.size};
 }
 if(!metrics.balanced.triangles||!metrics.low.triangles)throw Error("No farm geometry drew");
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
  const rev=process.env.RPG_TEST_REF;
  const content=rev&&benchFiles.has(rel)?execFileSync("git",["show",rev+":"+rel],{maxBuffer:10e6}):readFileSync(abs);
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
 if(!process.env.RPG_TEST_BASELINE){assert.equal(metrics.balanced.lights,0);assert(metrics.low.triangles<metrics.balanced.triangles);}
 console.log(JSON.stringify(metrics));
}finally{server.close();try{if(profile.startsWith(prefix)&&profile!==prefix)rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100});}catch{}}
