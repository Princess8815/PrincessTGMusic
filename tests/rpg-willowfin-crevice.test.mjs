import test from "node:test";
import assert from "node:assert/strict";
import {fillVillageCrevice,groundHeight,walkHeight,baseGroundHeight,slopeAt} from "../rpg/script/landscape-3d.js";
// Reproduce the sampled z=24 dry trough north of the cottage row.
const tile=(x,z)=>x>=43?"W":z===25&&x>=37&&x<=39?"H":x===36?"P":"G";
const center=(x,z)=>12.1-(x-36)*.07+(z-23)*.055-(z===24&&x>=37&&x<=42?1.7:0);
const w={id:"outside",visualTile:tile,streamGroundTile:tile,elevationAt:(x,z)=>center(x,z)/.44};
test("fill connects both shoulders at a walkable grade and shared ground matches walking height",()=>{
 for(let x=37.25;x<=41.75;x+=.25)for(let z=23.5;z<=25.5;z+=.125){
  const expected=baseGroundHeight(w,x,23.5)+(baseGroundHeight(w,x,25.5)-baseGroundHeight(w,x,23.5))*(z-23.5)/2;
  assert.ok(Math.abs(groundHeight(w,x,z)-expected)<.001);
  assert.equal(groundHeight(w,x,z),walkHeight(w,x,z));
  if(z>=23.75&&z<=24.75)assert.ok(slopeAt((a,b)=>walkHeight(w,a,b),x,z).grade<.55);
 }
 assert.ok(groundHeight(w,39.5,24.5)-baseGroundHeight(w,39.5,24.5)>1.5);
});
test("cottage elevations, roads, river and terrain outside the local patch are unchanged",()=>{
 for(const [x,z] of [[37.5,25.5],[38.5,26.5],[36.5,24.5],[43.5,24.5],[39.5,22.5],[39.5,28.5],[33.5,24.5]])assert.equal(groundHeight(w,x,z),baseGroundHeight(w,x,z));
 const wet={...w,waterModel:{sample:()=>({edge:.5,forcedChannel:true,height:5,depth:1})}};
 assert.equal(fillVillageCrevice(wet,39.5,24.5,4),4);
 const building={...w,buildings:[{x:38,y:24,width:1,height:1}]};
 assert.equal(fillVillageCrevice(building,38.5,24.5,8),8);
});
