import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {preserveCrossingWater,villageBridgeTile,willowfinCrossingWater} from "../rpg/script/willowfin-crossing.js";
import {bridgeSurface,bridgeTileModel} from "../rpg/script/bridge-3d.js";
import {createWaterField,waterMeshData} from "../rpg/script/water-system-3d.js";
import {createMoonmereReservoir} from "../rpg/script/moonmere-reservoir.js";
import {groundHeight,walkHeight,baseGroundHeight} from "../rpg/script/landscape-3d.js";
const map=JSON.parse(readFileSync(new URL("../rpg/json/maps/willowfin.json",import.meta.url),"utf8"));
const original=(x,z)=>map.tiles[z-22]?.[x-24]??"G";
const tile=(x,z)=>{
 const t=original(x,z);if(t!=="W"||preserveCrossingWater(x,z,t))return t;
 let distance=99;for(let dz=-5;dz<=5;dz++)for(let dx=-5;dx<=5;dx++){const v=original(x+dx,z+dz);if(v!=="W"&&v!=="B")distance=Math.min(distance,Math.hypot(dx,dz));}
 return distance<=1.5+.85*Math.sin(x*.47+z*.24)+.65*Math.cos(z*.61-x*.19)?distance<1.2?"G":"@":t;
};
const raw=(x,z)=>8.3-(z-34)*.035-(x-44)*.025,center=(x,z)=>raw(x+.5,z+.5);
const w={id:"outside",visualTile:tile};
const field=createWaterField({tile,centerHeight:center,crossing:willowfinCrossingWater(center)});
const ground=(x,z)=>bridgeSurface(w,x,z,(a,b)=>field.bed(a,b,raw(a,b)),raw,true);
const walk=(x,z)=>bridgeSurface(w,x,z,ground,raw);
test("original river width stays open through the village bridge and adjacent banks",()=>{
 for(let z=28;z<=37;z++)for(let x=43;x<=45;x++)assert.equal(tile(x,z),z===33||z===34?"B":"W");
 assert.equal(preserveCrossingWater(42,35,"W"),false);
 assert.equal(preserveCrossingWater(44,40,"W"),false);
 assert.equal(preserveCrossingWater(44,34,"P"),false);
 for(let z=30;z<=37;z+=.125)for(let x=43.25;x<=45.75;x+=.25){
  const s=field.sample(x,z);assert.ok(s?.edge>0);assert.ok(ground(x,z)<s.height-.018);
 }
});
test("water mesh extends through both bridge ends below its walkable deck",()=>{
 for(let z=33.15;z<35;z+=.2)for(let x=43.15;x<46;x+=.2){
  const s=field.sample(x,z);assert.ok(walk(x,z)-s.height>.75);assert.ok(s.flowZ>.99);
 }
 for(const z of [33.5,34.5]){
  assert.ok(Math.abs(walk(42.999,z)-walk(43.001,z))<.025);
  assert.ok(Math.abs(walk(45.999,z)-walk(46.001,z))<.025);
 }
 const mesh=waterMeshData(42,31,46,36,field,ground);
 assert.ok(mesh.indices.length>0);
 for(const z of [32.5,33.5,34.5,35.5])assert.ok(mesh.positions.some((x,i)=>i%3===0&&Math.abs(x-44.5)<.001&&Math.abs(mesh.positions[i+2]-z)<.001));
});
test("bridge deck planks have separate timber beams and piers with full lane coverage",()=>{
 const rows=[];for(let z=33;z<35;z++)for(let x=43;x<46;x++)bridgeTileModel((...a)=>rows.push(a),w,x,z,raw,ground);
 const planks=rows.filter(r=>r[0]==="box"&&r[7]===1.005);
 assert.equal(planks.length,24);
 for(let z=33.5;z<35;z++)for(let x=43.025;x<46;x+=.05)assert.ok(planks.some(r=>Math.abs(r[2]-x)<=r[5]/2&&Math.abs(r[4]-z)<=r[7]/2));
 assert.ok(rows.some(r=>r[1]===0x755337));assert.ok(rows.some(r=>r[1]===0x65503e));
 assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
});
test("local riverbank profile joins the wet shelf without an abrupt step",()=>{
 for(const z of [32,35.5])for(const x of [43,46])assert.ok(Math.abs(ground(x-.01,z)-ground(x+.01,z))<.15);
});

test("actual shared ground pipeline keeps reservoir shaping out of the open bridge channel",()=>{
 const native=createWaterField({tile,centerHeight:center,crossing:willowfinCrossingWater(center)});
 const world={id:"outside",visualTile:tile,streamGroundTile:tile,elevationAt:(x,z)=>center(x,z)/.44};
 world.reservoir=createMoonmereReservoir(world,tile,center,native);
 assert.ok(world.reservoir);
 world.waterModel=createWaterField({tile:(x,z)=>world.reservoir.tile(x,z)??tile(x,z),centerHeight:center,baseOrdinary:native.ordinary,reservoir:world.reservoir.sample});
 const bed=(x,z)=>groundHeight(world,x,z);
 let conflicting=0;
 for(let z=31.25;z<=36.25;z+=.25)for(let x=43.25;x<=45.75;x+=.25){
  const s=world.waterModel.ordinary(x,z);
  assert.ok(s?.forcedChannel);
  if(world.reservoir.affectsTerrain(x,z)&&world.reservoir.ground(x,z,baseGroundHeight(world,x,z))>s.height)conflicting++;
  assert.ok(bed(x,z)<=s.height-.8,"dry obstruction at "+x+","+z);
 }
 assert.ok(conflicting>0,"fixture must reproduce reservoir override");
 const mesh=waterMeshData(42,31,46,36,world.waterModel,bed,4,{layer:"ordinary"});
 for(let z=31.25;z<=36.25;z+=.25)for(let x=43.25;x<=45.75;x+=.25){
  assert.ok(mesh.positions.some((a,i)=>i%3===0&&Math.abs(a-x)<1e-6&&Math.abs(mesh.positions[i+2]-z)<1e-6),"missing water at "+x+","+z);
 }
 for(const z of [33.5,34.5]){
  assert.ok(walkHeight(world,44.5,z)-world.waterModel.sample(44.5,z).height>.75);
  assert.ok(Math.abs(walkHeight(world,42.999,z)-walkHeight(world,43.001,z))<.025);
  assert.ok(Math.abs(walkHeight(world,45.999,z)-walkHeight(world,46.001,z))<.025);
 }
});
