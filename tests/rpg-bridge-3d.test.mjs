import test from "node:test";
import assert from "node:assert/strict";
import {bridgeSurface,bridgeTileModel} from "../rpg/script/bridge-3d.js";
import {createWaterField} from "../rpg/script/water-system-3d.js";
import {cameraPitch,cameraPose} from "../rpg/script/world-view-3d.js";
test("bridge connects both banks with a continuous deck above flowing water",()=>{
 const tile=(x,z)=>x>=0&&x<3&&z>=0&&z<22?(z===10||z===11?"B":"W"):z===10||z===11?"P":"G";
 const raw=(x,z)=>8+z*.2+x*.03,w={id:"outside",visualTile:tile};
 const f=createWaterField({tile,centerHeight:(x,z)=>raw(x+.5,z+.5)}),ground=(x,z)=>f.bed(x,z,raw(x,z));
 const walk=(x,z)=>bridgeSurface(w,x,z,ground,raw);
 assert.ok(Math.abs(walk(-.001,10.5)-walk(0,10.5))<.01);
 assert.ok(Math.abs(walk(2.999,10.5)-walk(3.001,10.5))<.01);
 assert.equal(walk(1.5,10.5),walk(1.5,11.5));
 assert.ok(walk(1.5,10.5)>f.sample(1.5,10.5).height);
 assert.ok(bridgeSurface(w,1.5,10.5,ground,raw,true)<f.sample(1.5,10.5).height);
 const rows=[];bridgeTileModel((...a)=>rows.push(a),w,0,10,raw,ground);
 assert.ok(rows.length>8&&rows.every(a=>a.slice(2).every(Number.isFinite)));
});
test("first-person camera can look nearly straight up and down without flipping",()=>{
 for(const sign of [-1,1]){
  const p=cameraPitch("first",sign*100),q=cameraPose("first",.7,p,3,2,5);
  assert.ok(Math.abs(p)>1.56&&Math.abs(p)<Math.PI/2);
  assert.ok(Math.abs(q.target[1]-q.position[1])>9.99);
  assert.ok(Math.hypot(q.target[0]-q.position[0],q.target[2]-q.position[2])<.02);
 }
 assert.equal(cameraPitch("top",100),.65);assert.equal(cameraPitch("third",-100),-.65);
});
