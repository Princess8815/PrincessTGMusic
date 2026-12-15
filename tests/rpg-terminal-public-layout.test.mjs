import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld,canOccupy} from "../rpg/script/world.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {installTerminalOne} from "../rpg/script/terminal-one-route.js";
import {TERMINAL_LOWER as B,TERMINAL_STAIRS as RAMPS,TRAIN_HALLS,CENTRAL_TRACKS as TRACKS,centralTerrainOpenings,centralBlocked,centralDeckAt,stationRoomAt,STATION_DESTINATIONS} from "../rpg/script/terminal-public-layout.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {drawTerminalOne} from "../rpg/script/terminal-one-art.js";
import {walkHeight,slopeAt} from "../rpg/script/landscape-3d.js";
test("passengers can walk below four separate rail halls from the main lobby",async()=>{
 const old=globalThis.fetch,warn=console.warn;globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 let w,s;
 try{w=await loadWorld({placements:false});prepareWorldAssets(w);new ExpeditionWindow(w).attach({mapId:"outside",x:7.5*48,y:-39.5*48},{deferLadders:true});s=installTerminalOne(w).stops.get("willowfin-central");}finally{globalThis.fetch=old;console.warn=warn;}
 const p=(u,v)=>[s.x+.5-v,s.y+.5+u],t=w.tileSize;
 const can=(u,v)=>canOccupy(w,...p(u,v).map(q=>q*t),11,{terrainSlopes:true});

 for(const h of TRAIN_HALLS){
  const middle=(h.v0+19)/2;
  assert.ok(!can(h.track,middle),"no surface crossing");
  assert.ok(can(h.track,29.5),"tunnel crosses under each active or reserved track");
  assert.ok(Math.abs(walkHeight(w,...p(h.track,29.5))-(s.height+.02-B.depth))<.001);
  assert.ok(can(h.ramp,18.6),"ramp starts inside its hall");
 }
 for(let u=1.0;u<3.1;u+=.08)assert.ok(can(u,-6.54),"flat floor into hall");
 for(const u of RAMPS)for(let v=B.start+.3;v<=B.v0-.12;v+=.13){
  assert.ok(can(u,v),`ramp ${u},${v}`);
  assert.ok(slopeAt((x,z)=>walkHeight(w,x,z),...p(u,v)).grade<.72);
 }
 assert.ok(can(1,0)&&walkHeight(w,...p(1,0))<s.height+.5,"boarding is still on the live track");
 assert.equal(centralTerrainOpenings(w,-40,-90,30,0).length,5);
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
   if(a< -143||a>83||b< -31||b>126)continue;
   const k=a+","+b;if(visited.has(k)||!can(a/4,b/4))continue;
   if(Math.abs(walkHeight(w,...p(a/4,b/4))-walkHeight(w,...p(u/4,v/4)))>.18)continue;
   visited.add(k);open.push(k);
  }
 }
 for(const h of TRAIN_HALLS)assert.ok(visited.has(encode(h.ramp,18.75)),`reachable platform ${h.id}`);
 for(const [label,point] of Object.entries(STATION_DESTINATIONS))assert.ok(visited.has(encode(...point)),"reachable "+label);
 for(const [u,v] of [[8.5,0],[8.5,9],[14.5,0],[14.5,8],[17.44,-2.55]])assert.equal(can(u,v),false,"real partition blocks shortcuts");
 assert.equal(centralDeckAt(w,...p(0,0)),null);
 // Exercise the real movement loop on both slopes and two right-angle turns;
 // querying a collision point alone cannot catch a player stuck on a seam.
 const gamer=createPlayer(w),[sx,sz]=p(RAMPS[0],18.71);gamer.x=sx*t;gamer.y=sz*t;
 const walk=(u,v)=>{
  const [a,b]=p(u,v).map(q=>q*t);
  for(let i=0;i<1600&&Math.hypot(a-gamer.x,b-gamer.y)>1;i++){
   const dx=a-gamer.x,dy=b-gamer.y,n=Math.hypot(dx,dy);
   const input=new Set();input.touchVector={x:dx/n,y:dy/n,speed:Math.min(1,n/(gamer.speed*.02))};
   movePlayer(gamer,w,input,.02);
  }
  assert.ok(Math.hypot(a-gamer.x,b-gamer.y)<1,`movement reaches (${u},${v})`);
 };
 walk(RAMPS[0],29.5);
 walk(TRAIN_HALLS[3].ramp,29.5);
 walk(TRAIN_HALLS[3].ramp,18.6);
 walk(TRAIN_HALLS[3].ramp,29.5);
 walk(TRAIN_HALLS[0].ramp,29.5);
 walk(TRAIN_HALLS[0].ramp,18.6);

});
test("each rail shed has its own roof and the crossing is below track level",()=>{
 const meshes=[],signs=[];drawTerminalOne((...m)=>meshes.push(m),{x:7.5,z:-45.5,rotation:1,height:0,publicConcourse:true},()=>0,()=>true,(...s)=>signs.push(s[0]));
 assert.ok(["RESTROOMS","WAITING ROOM","TICKETS","LOWER CONCOURSE","MARKET HALL"].every(s=>signs.includes(s)));
 for(const h of TRAIN_HALLS){
  assert.ok(signs.includes(`PLATFORM ${h.id}`));
  // Local frame rotates across-track widths onto the world Z axis.
  assert.ok(meshes.some(m=>m[1]===0x39515e&&m[3]>5&&Math.abs(m[4]-(-45.5+h.track))<3&&m[7]>16),"individual roof over the railway");
 }
 assert.ok(meshes.some(m=>m[5]>38&&m[3]< -3.75&&m[6]<.3),"lower concourse spans all tracks below grade");
 assert.ok(meshes.some(m=>m[0]==="station-glass"&&m[3]>5.5),"rail and ticket halls have glazed skylights");
});
