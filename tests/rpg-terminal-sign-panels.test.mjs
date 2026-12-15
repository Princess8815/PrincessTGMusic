import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {mountTerminalPanel} from "../rpg/script/terminal-sign-panels.js";
import {drawCentralConcourse} from "../rpg/script/terminal-public-art.js";
import {drawStationServices} from "../rpg/script/terminal-one-services.js";

test("the real Three.js sign material reads left to right from either approach",()=>{
 for(const r of [0,1,2,3])for(const reverse of [false,true]){
  const group=new T.Group(),g=new T.PlaneGeometry(1,1),m=new T.MeshBasicMaterial({side:T.FrontSide});
  const faces=mountTerminalPanel(T,group,g,m,{r,toWorld:(x,z)=>[10+x,20+z]},0,4,0,3,.5,reverse);
  group.updateMatrixWorld(true);
  for(let i=0;i<2;i++){
   const face=faces[i],normal=new T.Vector3(0,0,1).applyQuaternion(face.quaternion),right=new T.Vector3(1,0,0).applyQuaternion(face.quaternion);
   const read=(screenX)=>{
    const eye=face.position.clone().addScaledVector(normal,2).addScaledVector(right,screenX);
    const hits=new T.Raycaster(eye,normal.clone().negate()).intersectObjects(faces);
    assert.equal(hits.length,1,"only one outward-facing sign is visible");
    assert.equal(hits[0].object,face);return hits[0].uv.x;
   };
   assert.ok(read(-.7)<.50&&read(.7)>.50,"glyph U increases left to right from this side");
  }
 }
});
test("arrival wayfinding is mounted and the information desk has one supported label",()=>{
 const t={x:7,y:-46,z:-45.5,rotation:1,xVisual:7.5,height:0,stationId:"willowfin-central"};
 const meshes=[],signs=[],add=(...a)=>meshes.push(a),sign=(...a)=>signs.push(a),world={};
 drawStationServices(add,world,t,sign,()=>{});
 assert.equal(signs.filter(r=>r[0].includes("INFORMATION")).length,1);
 const [desk]=signs;
 const [sx,sz]=desk[7].toWorld(0,0);
 assert.ok(meshes.some(([,c,x,y,z,w,h,d])=>c===0x356566&&Math.abs(x-sx)<.025&&Math.abs(z-sz)<.08&&Math.abs(y-desk[2])<.03),"the information lettering sits on the physical counter fascia");
 const art=[],labels=[],frame={r:1,toWorld:(u,v)=>[7.5-v,-45.5+u]};
 drawCentralConcourse((...a)=>art.push(a),{x:7.5,z:-45.5,height:0},()=>0,(...a)=>labels.push(a),frame);
 assert.ok(labels.some(a=>a[0]==="WILLOWFIN CENTRAL"&&a[2]>3.5),"large station name is above the entry, not inside a lintel");
 assert.ok(labels.some(a=>a[0].includes("TICKETS")&&a[0].includes("PLATFORMS")));
});
