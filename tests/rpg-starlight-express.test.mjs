
import assert from "node:assert/strict";
import test from "node:test";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {makeExpressKit,makeExpressCar,poseExpressDoors,EXPRESS_HULL,EXPRESS_HALF_LENGTH,EXPRESS_DOOR,EXPRESS_BASE} from "../rpg/script/starlight-train-exterior.js";
test("real geometry has a shaped cab, restrained mesh count, and opening doors on the correct side",()=>{
 const kit=makeExpressKit(T),cab=makeExpressCar(T,kit,0),coach=makeExpressCar(T,kit,1),rear=makeExpressCar(T,kit,2);
 assert.equal(kit.cab.children.length,6);
 assert.equal(kit.coach.children.length,6);
 assert.notEqual(kit.cab.children[0].geometry.attributes.position.count,kit.coach.children[0].geometry.attributes.position.count);
 for(const car of [cab,coach,rear]){
  const box=new T.Box3().setFromObject(car.root);
  assert.ok(box.max.y>EXPRESS_HULL.at(-1).at(-1));assert.ok(box.max.z-box.min.z>2.5);
  const start=car.doors.map(({leaf})=>leaf.position.z);
  poseExpressDoors(car,1,1);
  for(const [i,{side,leaf}] of car.doors.entries())assert.equal(leaf.position.z!==start[i],side*(car.index===2?-1:1)===1);
  poseExpressDoors(car,1,0);
  assert.deepEqual(car.doors.map(({leaf})=>leaf.position.z),start);
 }
 assert.ok(EXPRESS_HALF_LENGTH>3.7);
});

 test("a standing avatar fits through an actual cutout in the full-size coach",()=>{
  const kit=makeExpressKit(T),car=makeExpressCar(T,kit,1),door=EXPRESS_DOOR;
  assert.ok(door.halfWidth*2>.85&&door.head-door.sill>1.25);
  const ray=(y,z)=>{
   car.root.updateMatrixWorld(true);
   return new T.Raycaster(new T.Vector3(1.9,y,z),new T.Vector3(-1,0,0)).intersectObject(car.root,true)[0]?.point.x;
  };
  assert.ok(ray(.62,door.offset+.030)>.56,"the closed doors cover the doorway");
  poseExpressDoors(car,1,1);
  for(const offset of [-.24,0,.24])for(const y of [door.sill-EXPRESS_BASE+.09,.98,door.head-EXPRESS_BASE-.086]){
   assert.ok(ray(y,door.offset+offset)<.30,"avatar-sized aperture has no invisible panel");
  }
 });

 test("side windows have transparent panes with visible seats and aisle behind them",()=>{
  const kit=makeExpressKit(T),coach=makeExpressCar(T,kit,1);
  coach.root.updateMatrixWorld(true);
  const ray=new T.Raycaster(new T.Vector3(1.9,1.08,.08*1.5),new T.Vector3(-1,0,0));
  const hits=ray.intersectObject(coach.root,true);
  assert.ok(hits[0].object.material.transparent&&hits[0].object.material.opacity<.22);
  const inside=new T.Raycaster(new T.Vector3(.55,1.08,.03),new T.Vector3(-1,-.8,0).normalize());
  assert.ok(inside.intersectObject(coach.root,true).some(hit=>hit.object.material.emissive?.getHex()===0x3b3024&&Math.abs(hit.point.x)<.55));
 });
