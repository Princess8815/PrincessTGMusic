import test from "node:test";
import assert from "node:assert/strict";
import {createMoonmereReservoir,RESERVOIR_LEVEL,reservoirShore,reservoirDamTile} from "../rpg/script/moonmere-reservoir.js";
import {createWaterField,waterMeshData} from "../rpg/script/water-system-3d.js";
const w={tileSize:48,buildings:[{x:47,y:51,width:6,height:3}],portals:[{x:49.5,y:54,target:"bank"}],objects:[{type:"npc",x:63,y:58}]};
const rawTile=(x,z)=>z===54&&x<53?"P":x===70?"P":x>=43&&x<=45&&z<=43?"W":"G";
const h=(x,z)=>5-(x-44)*.09;
test("water fills both screenshot locations, stays connected and preserves roads and buildings",()=>{
 const lake=createMoonmereReservoir(w,rawTile,h);
 assert.ok(lake.wet.size>100);assert.ok(lake.dam.size>=5);
 for(const [x,z] of [[44,43],[49,48],[61,52]])assert.equal(lake.tile(x,z),"W");
 assert.equal(lake.tile(49,52),null);assert.equal(lake.tile(49,54),null);assert.equal(lake.tile(70,52),null);
 for(const k of lake.wet)assert.ok(!lake.protectedTiles.has(k));
 for(const k of lake.dam){const [x,z]=k.split(",").map(Number);assert.equal(lake.tile(x,z),"|");assert.ok(lake.ground(x+.5,z+.5,1)>RESERVOIR_LEVEL);}
 const seen=new Set(["59,52"]),q=[[59,52]];for(let i=0;i<q.length;i++)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,z=q[i][1]+dz,k=x+","+z;if(lake.isWet(x,z)&&!seen.has(k)){seen.add(k);q.push([x,z]);}}
 assert.equal(seen.size,lake.wet.size);
});
test("flat reservoir surface meets a higher inlet and produces mesh above its bed",()=>{
 const lake=createMoonmereReservoir(w,rawTile,h),f=createWaterField({tile:(x,z)=>lake.tile(x,z)??rawTile(x,z),centerHeight:h,authored:lake.isWet,reservoir:lake.sample});
 assert.ok(f.sample(44.5,43.5).height>RESERVOIR_LEVEL);
 for(const [x,z] of [[57.5,50.5],[61.5,52.5],[64.5,52.5]]){const s=f.sample(x,z);assert.equal(s.height,RESERVOIR_LEVEL);assert.ok(lake.ground(x,z,5)<s.height);}
 const mesh=waterMeshData(55,48,65,55,f,(x,z)=>lake.ground(x,z,5),4,{layer:"ordinary"});assert.ok(mesh.indices.length>0);assert.ok(mesh.positions.every(Number.isFinite));
});
test("saved flooded positions can find dry shore; dry saves are not relocated",()=>{
 const lake=createMoonmereReservoir(w,rawTile,h),world={...w,reservoir:lake};
 const q=reservoirShore(world,61.5*48,52.5*48,(x,z)=>rawTile(Math.floor(x/48),Math.floor(z/48))==="G");
 assert.ok(q);assert.equal(lake.tile(Math.floor(q.x/48),Math.floor(q.y/48)),null);assert.equal(reservoirShore(world,75*48,60*48,()=>true),null);
 const rows=[];reservoirDamTile((...a)=>rows.push(a),66.5,52.5,3.65);assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)));
});

test("southern retaining cliff supports the lake and tapers continuously into low valley",()=>{
 const lake=createMoonmereReservoir(w,rawTile,h);
 const x=59.5;let edge=0;for(let z=50;z<60;z+=.025)if(lake.sample(x,z)?.edge>=0)edge=z;
 const low=1.25,ground=z=>lake.ground(x,z,low);
 assert.ok(edge>55);
 assert.ok(ground(edge+.55)>RESERVOIR_LEVEL+.25);
 assert.ok(ground(edge+1.4)>low+.5);
 assert.ok(Math.abs(ground(edge+3.5)-low)<.001);
 assert.ok(lake.cliffWeight(x,edge+1)>.4);
 assert.equal(lake.cliffWeight(x,edge+4),0);
 assert.ok(Math.abs(ground(edge+.05)-ground(edge-.05))<.25);
 for(let z=edge+.5;z<edge+3.2;z+=.05)assert.ok(Math.abs(ground(z+.05)-ground(z))<.20);
 assert.equal(lake.ground(49.5,54.5,low),low);
});

test("Willowfin river joins the reservoir without a dry break and uses flowing cascade triangles",()=>{
 const tile=(x,z)=>x>=43&&x<=45&&z>=23&&z<=44?"W":"G",height=(x,z)=>8-(z-40)*.07;
 const native=createWaterField({tile,centerHeight:height});
 const lake=createMoonmereReservoir({},tile,height,native);
 const field=createWaterField({tile:(x,z)=>lake.tile(x,z)??tile(x,z),centerHeight:height,reservoir:lake.sample,baseOrdinary:native.ordinary});
 const ground=(x,z)=>lake.sample(x,z)||lake.affectsTerrain(x,z)?lake.ground(x,z,height(x,z)):native.bed(x,z,height(x,z));
 for(let z=36;z<=44.4;z+=.1){
  const s=field.sample(44.5,z);assert.ok(s?.edge>0);
  assert.ok(ground(44.5,z)<s.height);
  if(z<37.7)assert.equal(s.height,native.sample(44.5,z).height);
 }
 assert.ok(field.sample(44.5,42.5).height-field.sample(44.5,44.1).height>2);
 const mesh=waterMeshData(41,37,48,46,field,ground,4,{layer:"ordinary"});
 assert.ok(mesh.indices.length>0&&mesh.falls.length>0);
 assert.ok(mesh.positions.every(Number.isFinite));
 for(let i=0;i<mesh.positions.length;i+=3){
  const [x,y,z]=mesh.positions.slice(i,i+3),ix=Math.floor(x*4+1e-7),iz=Math.floor(z*4+1e-7),u=x*4-ix,v=z*4-iz;
  const a=ground(ix/4,iz/4),b=ground((ix+1)/4,iz/4),c=ground(ix/4,(iz+1)/4),d=ground((ix+1)/4,(iz+1)/4);
  const floor=u+v<=1?a*(1-u-v)+b*u+c*v:b*(1-v)+c*(1-u)+d*(u+v-1);
  assert.ok(y>=floor+.017);
 }
});

test("South Willowfin gully has a shallow dry escape ramp without changing buildings or road",()=>{
 const tile=(x,z)=>z>=54&&z<=55?"P":x>=43&&x<=45&&z>=23&&z<=44?"W":"G";
 const h=(x,z)=>7.5-4*Math.exp(-((z-46.5)**2)/3-((x-42.5)**2)/3);
 const height=(x,z)=>h(x+.5,z+.5);
 const native=createWaterField({tile,centerHeight:height});
 const world={buildings:[{x:47,y:51,width:6,height:3},{x:35,y:43,width:4,height:3}]};
 const lake=createMoonmereReservoir(world,tile,height,native);
 const ground=(x,z)=>lake.ground(x,z,h(x,z));
 assert.ok(ground(42.5,46.5)>h(42.5,46.5)+2);
 for(let z=46;z<54.4;z+=.1){
  assert.ok(!lake.tile(42,Math.floor(z)));
  const rise=(ground(42.5,z+.1)-ground(42.5,z))/.1;
  assert.ok(Math.abs(rise)<.65,"walkable grade at "+z+": "+rise);
 }
 for(const b of world.buildings)for(let x=b.x+.1;x<b.x+b.width;x+=.5)for(let z=b.y+.1;z<b.y+b.height;z+=.5){
  assert.equal(lake.escapeWeight(x,z),0);assert.equal(ground(x,z),h(x,z));
 }
 assert.equal(ground(42.5,54.5),h(42.5,54.5));
 for(const k of lake.wet){const [x,z]=k.split(",").map(Number);assert.equal(lake.escapeWeight(x+.5,z+.5),0);}
 assert.equal(lake.escapeWeight(34,46.5),0);
});
