import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld,canOccupy} from "../rpg/script/world.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {installTerminalOne} from "../rpg/script/terminal-one-route.js";
import {CENTRAL_BRIDGE as B,CENTRAL_RAMPS as RAMPS,CENTRAL_TRACKS as TRACKS,centralBlocked,centralDeckAt,stationRoomAt,STATION_DESTINATIONS} from "../rpg/script/terminal-public-layout.js";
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
 assert.ok(can(11.12,-6)&&can(2.82,-6.53),"plaza and platform doors open");
 for(let u=10.18;u<=12.04;u+=.14)for(let v=-7.45;v<=-.9;v+=.13){
  assert.ok(can(u,v),`the full sightline stays clear of furniture and frames: ${u},${v}`);
 }
 assert.ok(can(12.55,.96)&&!can(13.58,.96),"the side information counter is approachable and solid");
 assert.ok(can(17.44,-4.4)&&can(17.44,-.91),"both restroom doors open");
 assert.ok(!can(18.7,-2.55),"full privacy partition between restrooms");
 assert.ok(!centralBlocked(w,...p(7,0),0));
 // Walk the same continuous collision surface as a player. Reach each room
 // from its actual door, including turns and the separate inter-room passage.
 const rooms={ticket:"tickets",market:"market",waiting:"waiting",facilities:"restrooms",platformCorridor:"platforms"};
 for(const [name,id] of Object.entries(rooms))assert.equal(stationRoomAt(...STATION_DESTINATIONS[name]).id,id);
 const encode=(u,v)=>[Math.round(u*4),Math.round(v*4)].join(","),start=encode(...STATION_DESTINATIONS.entrance),open=[start],visited=new Set(open);
 for(let i=0;i<open.length;i++){
  const [u,v]=open[i].split(",").map(Number);
  for(const [a,b] of [[u+1,v],[u-1,v],[u,v+1],[u,v-1]]){
   if(a<6||a>81||b< -31||b>72)continue;
   const k=a+","+b;if(visited.has(k)||!can(a/4,b/4))continue;
   if(Math.abs(walkHeight(w,...p(a/4,b/4))-walkHeight(w,...p(u/4,v/4)))>.18)continue;
   visited.add(k);open.push(k);
  }
 }
 for(const [label,point] of Object.entries(STATION_DESTINATIONS))assert.ok(visited.has(encode(...point)),"reachable "+label);
 for(const [u,v] of [[8.5,0],[8.5,9],[14.5,0],[14.5,8],[17.44,-2.55]])assert.equal(can(u,v),false,"real partition blocks shortcuts");
 assert.equal(centralDeckAt(w,...p(0,0)),null);
});
test("large passenger hall and high glazed footbridge are modeled",()=>{
 const meshes=[],signs=[];drawTerminalOne((...m)=>meshes.push(m),{x:7.5,z:-45.5,rotation:1,height:0,publicConcourse:true},()=>0,()=>true,(...s)=>signs.push(s[0]));
 assert.ok(["RESTROOMS","WAITING ROOM","TICKETS","PLATFORMS 1–4","MARKET HALL"].every(s=>signs.includes(s)));
 assert.ok(meshes.some(m=>m[5]>11&&m[3]>3.9&&m[6]<.30),"deck physically spans all rail lines");
 assert.ok(meshes.some(m=>m[5]>11&&m[3]>6),"glazed overhead passage has its own roof");
 assert.ok(meshes.some(m=>m[0]==="station-glass"&&m[3]>5.5),"the atrium has a glazed skylight");
});
