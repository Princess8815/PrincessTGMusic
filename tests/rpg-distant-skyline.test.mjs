import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {distantVistaAt,updateDistantSkyline,disposeDistantSkylines} from "../rpg/script/distant-skyline.js";
import {globalTile,elevationAtGlobal} from "../rpg/script/expedition.js";

const views=[
 ["Glasswater",59,24,172,62,-12],
 ["Pearl Harbour",-380,209,-393,21,276],
 ["Stormwatch Observatory",204,225,270,64,155],
 ["Moonward Ruins",-276,-210,-326,40,-275],
];
const world={id:"outside",tileSize:32,tiles:[]};
const character=(x,z)=>({x:x*32,y:z*32});
const sky=new T.Color(0xb4d5e6);

test("four authored vistas appear only from their own approach and not at the destinations",()=>{
 for(const [name,x,z,fx,,fz] of views){
  const vista=distantVistaAt("outside","first",false,x,z);
  assert.equal(vista?.vista.name,name);
  assert.ok(vista.fade>=.6);
  assert.equal(distantVistaAt("outside","first",false,fx,fz),null);
  assert.equal(distantVistaAt("outside","first",true,x,z),null);
  assert.equal(distantVistaAt("outside","top",false,x,z),null);
  assert.equal(distantVistaAt("house","first",false,x,z),null);
  assert.ok(!["W","^","#","~"].includes(globalTile(world,x,z,{})));
 }
});

test("vendored Three.js builds finite geometries with a center inside a normal first-person frustum",()=>{
 const view={T,scene:new T.Scene()};
 for(const [name,x,z,fx,fy,fz] of views){
  const eyeY=elevationAtGlobal(x,z)+1.05;
  const camera=new T.PerspectiveCamera(65,16/9,.025,160);
  camera.position.set(x,eyeY,z);
  camera.lookAt(fx,eyeY,fz);
  camera.updateMatrixWorld();
  const px=new T.Vector3(fx,fy,fz).project(camera);
  assert.ok(Math.abs(px.x)<1&&Math.abs(px.y)<1&&Math.abs(px.z)<1,name);
  // Check the sightline over the locally rendered terrain from eye height.
  const distance=Math.hypot(fx-x,fz-z);
  for(let d=1;d<=28;d++){
   const t=d/distance;
   assert.ok(elevationAtGlobal(x+(fx-x)*t,z+(fz-z)*t)<eyeY+(fy-eyeY)*t,name);
  }
  updateDistantSkyline(view,world,character(x,z),"first",sky,1);
  assert.equal(view.distantSkyline.name,name+" (scenery only)");
  const visible=view.scene.children.filter(g=>g.visible);
  assert.deepEqual(visible,[view.distantSkyline]);
  assert.ok(visible[0].children.length<=9);
  for(const mesh of visible[0].children){
   assert.ok(mesh.isInstancedMesh);
   mesh.computeBoundingSphere();
   assert.ok(Number.isFinite(mesh.boundingSphere.radius));
   assert.ok(mesh.instanceColor.array.every(Number.isFinite));
  }
 }
 updateDistantSkyline(view,world,character(0,0),"first",sky,1);
 assert.ok(view.scene.children.every(g=>!g.visible));
 disposeDistantSkylines(view);
 assert.equal(view.scene.children.length,0);
});
