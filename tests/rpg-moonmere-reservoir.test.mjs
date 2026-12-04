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

test("west-facing hillside north of AxKEA is raised into the existing crest, not cut into a southern ramp",()=>{
 const tile=(x,z)=>z>=48&&z<51&&x>=36&&x<42?"F":x>=43&&x<=45&&z>=23&&z<=44?"W":x===32||x===33?"P":"G";
 const raw=(x,z)=>7.8-.2*Math.max(0,x-35.5)-2.8*Math.exp(-((x-42.5)**2)/5-((z-46.5)**2)/3);
 const native=createWaterField({tile,centerHeight:(x,z)=>raw(x+.5,z+.5)});
 const lake=createMoonmereReservoir({buildings:[{x:36,y:48,width:6,height:3}]},tile,(x,z)=>raw(x+.5,z+.5),native);
 const ground=(x,z)=>lake.ground(x,z,raw(x,z));
 for(let z=46.15;z<=46.85;z+=.1)for(let x=35.5;x<43;x+=.1){
  assert.ok(ground(x,z)>=raw(x,z)-1e-8);
  assert.ok(Math.abs(ground(x+.1,z)-ground(x,z))/.1<.65,"westward slope at "+x+","+z);
 }
 for(let x=36.05;x<42;x+=.2)for(let z=48.05;z<51;z+=.2)assert.equal(lake.westSlopeWeight(x,z),0);
 for(const k of lake.wet){const [x,z]=k.split(",").map(Number);assert.equal(lake.westSlopeWeight(x+.5,z+.5),0);}
 assert.equal(lake.westSlopeWeight(42.5,52.5),0);
 assert.equal(lake.westSlopeWeight(33.5,46.5),0);
});
