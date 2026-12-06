import test from "node:test";
import assert from "node:assert/strict";
import {fillNorthFieldsCrevice,groundHeight,walkHeight,baseGroundHeight,slopeAt} from "../rpg/script/landscape-3d.js";
import {headwaterContour} from "../rpg/script/willowfin-headwaters.js";
// Two depressed rows, using the sampled North Willowfin elevation profile.
const center=(x,z)=>10.8-.065*(x-45)+.045*(z-14)-([15,16].includes(z)?1.55:0);
const tile=(x,z)=>headwaterContour(x+.5,z+.5)>=0?"W":x===36||z===11||z===20?"P":"G";
const w={id:"outside",visualTile:tile,streamGroundTile:tile,elevationAt:(x,z)=>center(x,z)/.44,waterModel:{sample:(x,z)=>{const edge=headwaterContour(x,z);return edge>=-.65?{edge,height:9.5,depth:.6,forcedChannel:edge>=0}:null;},bed:(x,z,h)=>headwaterContour(x,z)>=0?Math.min(h,8.9):h}};
test("reported trap tile and dry approach are filled to a walkable grade",()=>{
 const h=(x,z)=>walkHeight(w,x,z);
 for(let x=41.5;x<=47.5;x+=.25)for(let z=14.5;z<=17.5;z+=.125){
  if(headwaterContour(x,z)>-.65||tile(Math.floor(x),Math.floor(z))==="W")continue;
  const target=baseGroundHeight(w,x,14.5)+(baseGroundHeight(w,x,17.5)-baseGroundHeight(w,x,14.5))*(z-14.5)/3;
  assert.ok(Math.abs(h(x,z)-target)<.001);
  assert.equal(h(x,z),groundHeight(w,x,z));assert.ok(slopeAt(h,x,z).grade<.55,"unsafe dry repair at "+x+","+z);
 }
 assert.ok(h(47.5,15.5)-baseGroundHeight(w,47.5,15.5)>1.5);
 assert.ok(slopeAt(h,47.5,15.5).grade<.55);
});
test("river, road, buildings, other regions and original shoulders remain unchanged",()=>{
 for(let z=14.5;z<=17.5;z+=.125)for(let x=43;x<=51;x+=.125)if(headwaterContour(x,z)>=0)assert.equal(fillNorthFieldsCrevice(w,x,z,8.9),8.9);
 for(const [x,z] of [[36.75,15.5],[47.5,12.5],[47.5,19.5],[35,15.5],[47.5,20.5],[52,15.5]])assert.equal(fillNorthFieldsCrevice(w,x,z,8),8);
 assert.equal(fillNorthFieldsCrevice({...w,buildings:[{x:46,y:15,width:2,height:2}]},47.5,15.5,8),8);
 assert.equal(fillNorthFieldsCrevice({...w,id:"shop"},47.5,15.5,8),8);
});
