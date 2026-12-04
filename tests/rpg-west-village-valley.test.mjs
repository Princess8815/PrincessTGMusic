import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fillWestVillageValley,fillWestCottagePocket,groundHeight,walkHeight,baseGroundHeight,slopeAt} from "../rpg/script/landscape-3d.js";
import {exteriorLayout} from "../rpg/script/building-access-3d.js";
const read=name=>JSON.parse(readFileSync(new URL("../rpg/json/maps/"+name+".json",import.meta.url),"utf8"));
const village=read("willowfin"),mines=read("mines");
const tile=(x,z)=>z>=22&&z<46?(x>=24?village.tiles[z-22]?.[x-24]:mines.tiles[z-22]?.[x])??"G":"G";
// Reproduce the sampled dry seam depression and its southern road shoulder.
const heights=[9.8,9.6,8.3,6.3,4.2,2.5,1.8,1.8,1.8,1.8,1.8,1.8,2.4,4.1,6.1,8,9.2,9.3,9.3,9.3];
const raw=(x,z)=>{const q=Math.max(0,Math.min(19,x-13)),i=Math.floor(q),low=heights[i]+(heights[Math.min(19,i+1)]-heights[i])*(q-i),blend=Math.max(0,Math.min(1,(z-25)/5));return low*(1-blend)+(9.15-.025*(x-24))*blend;};
const w={id:"outside",visualTile:tile,streamGroundTile:tile,elevationAt:(x,z)=>raw(x,z)/.44};
const walk=(x,z)=>walkHeight(w,x,z);
test("reported valley is filled across its width with a walkable route to the southern road",()=>{
 assert.ok(walk(24.5,24.5)-baseGroundHeight(w,24.5,24.5)>6);
 for(let x=14;x<=29;x+=.05)assert.ok(slopeAt(walk,x,24.5).grade<.78,"cross valley "+x);
 for(let z=24.5;z<=31.5;z+=.05)assert.ok(slopeAt(walk,24.5,z).grade<.78,"south route "+z);
 for(let x=18;x<=24.5;x+=.25)for(let z=22;z<=29;z+=.25)assert.equal(walk(x,z),groundHeight(w,x,z));
});
test("roads, water, protected plots and terrain outside the corridor remain unchanged",()=>{
 for(const [x,z] of [[10.5,24.5],[32.5,24.5],[24.5,33.5],[24.5,1.5]])assert.equal(groundHeight(w,x,z),baseGroundHeight(w,x,z));
 const wet={...w,waterModel:{sample:()=>({edge:.2})}};
 assert.equal(fillWestVillageValley(wet,24.5,24.5,2),2);
 for(const extra of [{farmTerrain:new Map([["24,24","G"]])},{combatTerrain:new Map([["24,24","G"]])},{buildings:[{x:24,y:24,width:1,height:1}]},{id:"shop"}])assert.equal(fillWestVillageValley({...w,...extra},24.5,24.5,2),2);
});

test("remaining cottage foundation pocket is raised to the neighboring plateau",()=>{
 for(let x=24.5;x<=31;x+=.125)for(let z=25;z<=29;z+=.125){
  assert.ok(slopeAt(walk,x,z).grade<.72,"steep apron "+x+","+z);
  assert.ok(walk(x,z)>=baseGroundHeight(w,x,z)-1e-8);
 }
 assert.ok(walk(28.5,26.5)-baseGroundHeight(w,28.5,26.5)>.9);
 const b={x:26,y:25,width:4,height:3};
 const scene={...w,buildings:[b],portals:[{x:27.5,y:28}]};
 const ground=(x,z)=>groundHeight(scene,x,z),layout=exteriorLayout(scene,b,ground);
 const old=exteriorLayout(scene,b,(x,z)=>baseGroundHeight(scene,x,z));
 assert.ok(old.supports.some(s=>s.top-s.bottom>1));
 assert.ok(layout.supports.every(s=>s.top-s.bottom<.35));
 assert.ok(Math.abs(ground(28,28.5)-layout.base)<.25);
 for(const extra of [{waterModel:{sample:()=>({edge:.2})}},{farmTerrain:new Map([["28,26","G"]])},{combatTerrain:new Map([["28,26","G"]])},{id:"shop"}])assert.equal(fillWestCottagePocket({...w,...extra},28.5,26.5,2),2);
 assert.equal(fillWestCottagePocket(w,32.5,27.5,2),2);
});
