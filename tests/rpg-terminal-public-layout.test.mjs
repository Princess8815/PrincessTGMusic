import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld,canOccupy} from "../rpg/script/world.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {installTerminalOne} from "../rpg/script/terminal-one-route.js";
import {CENTRAL_BRIDGE as B,CENTRAL_RAMPS as RAMPS,CENTRAL_TRACKS as TRACKS,centralBlocked,centralDeckAt} from "../rpg/script/terminal-public-layout.js";
import {drawTerminalOne} from "../rpg/script/terminal-one-art.js";
import {walkHeight,slopeAt} from "../rpg/script/landscape-3d.js";
test("passengers can walk the whole raised connection; ground-level track crossing is blocked",async()=>{
 const old=globalThis.fetch,warn=console.warn;globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 let w,s;
 try{w=await loadWorld({placements:false});prepareWorldAssets(w);new ExpeditionWindow(w).attach({mapId:"outside",x:7.5*48,y:-39.5*48},{deferLadders:true});s=installTerminalOne(w).stops.get("willowfin-central");}finally{globalThis.fetch=old;console.warn=warn;}
 const p=(u,v)=>[s.x+.5-v,s.y+.5+u],t=w.tileSize;
 const can=(u,v)=>canOccupy(w,...p(u,v).map(q=>q*t),11,{terrainSlopes:true});
 for(const u of TRACKS)assert.ok(!can(u,0),"no surface crossing");
 for(const u of TRACKS.slice(0,3)){assert.ok(can(u,7.08),"footbridge crosses tracks 1–3 to platform 4");assert.ok(Math.abs(walkHeight(w,...p(u,7.08))-(s.height+B.rise))<.001);}
 assert.ok(can(1,0)&&walkHeight(w,...p(1,0))<s.height+.5,"boarding is at the low platform, not the ramp");
 for(let u=1.0;u<3.1;u+=.08)assert.ok(can(u,-6.54),"flat floor into hall");
 for(const u of RAMPS)for(let v=B.start+.3;v<=B.landing-.42;v+=.13){
  assert.ok(can(u,v),`ramp ${u},${v}`);
  assert.ok(slopeAt((x,z)=>walkHeight(w,x,z),...p(u,v)).grade<.72);
 }
 assert.ok(can(8.64,0)&&can(2.82,-6.53),"plaza and platform doors open into hall");
 assert.ok(can(5.08,5.1)&&can(7.33,5.1),"both restroom doors open");
 assert.ok(!can(6.2,5.1),"restroom partition in between");
 assert.ok(!centralBlocked(w,...p(7,0),0));
 assert.equal(centralDeckAt(w,...p(0,0)),null);
});
test("large passenger hall and high glazed footbridge are modeled",()=>{
 const meshes=[],signs=[];drawTerminalOne((...m)=>meshes.push(m),{x:7.5,z:-45.5,rotation:1,height:0,publicConcourse:true},()=>0,()=>true,(...s)=>signs.push(s[0]));
 assert.ok(signs.includes("RESTROOMS")&&signs.some(s=>s.includes("VIA FOOTBRIDGE")));
 assert.ok(meshes.some(m=>m[5]>11&&m[3]>3.9&&m[6]<.30),"deck physically spans all rail lines");
 assert.ok(meshes.some(m=>m[5]>11&&m[3]>6,"glazed overhead passage has its own roof"));
});
