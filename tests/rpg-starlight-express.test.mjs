
import assert from "node:assert/strict";
import test from "node:test";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {makeExpressKit,makeExpressCar,poseExpressDoors,EXPRESS_HULL,EXPRESS_HALF_LENGTH} from "../rpg/script/starlight-train-exterior.js";
test("real geometry has a shaped cab, restrained mesh count, and opening doors on the correct side",()=>{
 const kit=makeExpressKit(T),cab=makeExpressCar(T,kit,0),coach=makeExpressCar(T,kit,1),rear=makeExpressCar(T,kit,2);
 assert.equal(kit.cab.children.length,4);
 assert.equal(kit.coach.children.length,3);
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
