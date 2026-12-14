import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {PARK_RIDES,parkRideMechanism,parkRidePose} from "../rpg/script/theme-park-rides.js";
import {buildThemePark3D,updateThemePark3D} from "../rpg/script/theme-park-3d.js";
function fixture(){
 const staticRoot=new T.Group(),entities=new Map(),mat=new T.MeshBasicMaterial();
 const geom=new T.BoxGeometry(1,1,1);
 const view={T,staticRoot,entities,geo:Object.fromEntries(["box","ball","cylinder","cone","leaf","ring"].map(k=>[k,geom])),
  material:()=>mat,piece(group,_,_c,x,y,z,w,h,d){const m=new T.Mesh(geom,mat);m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m;},
  entity(id){if(!entities.has(id))entities.set(id,{g:new T.Group(),used:true});const e=entities.get(id);e.used=true;return e.g;}
 };
 const parkStations=Object.keys(PARK_RIDES).map((id,i)=>({id,x:16+i%3*28,z:i<3?15:44,baseY:0,yaw:0}));
 const scene={themePark:true,parkStations,width:88,height:80,tileSize:32};
 return {scene,view,entities};
}
test("all six rides build finite Three geometry with stable in-scene caching",()=>{
 const {scene,view}=fixture(),park=buildThemePark3D(view,scene);
 assert.equal(buildThemePark3D(view,scene),park);
 let paths=0,instances=0;
 park.traverse(o=>{
  if(o.geometry?.type==="TubeGeometry"){
   paths++;
   assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  }
  if(o.isInstancedMesh){
   instances+=o.count;
   assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  }
 });
 assert.ok(paths>=12,paths);assert.ok(instances>250,instances);
 park.removeFromParent();park.dispose();
 assert.notEqual(buildThemePark3D(view,scene),park);
});
test("vehicle, queue and local rider guests follow the real synchronized tile positions",()=>{
 const {scene,view,entities}=fixture(),park=buildThemePark3D(view,scene);
 const s=scene.parkStations[5],progress=.31,pose=parkRidePose(s.id,s,progress,-1),target={x:s.x,y:0,z:s.z+8};
 const p={x:s.x*32,y:s.z*32,parkRideView:{
  vehicles:[{rideId:s.id,station:s,progress,pose}],
  player:{phase:"queue",target},
  guests:[...Array.from({length:40},(_,i)=>({id:"away-"+i,x:1,y:0,z:1})),{id:"near",x:s.x,y:0,z:s.z+2}]
 }};
 updateThemePark3D(view,scene,p,3,(x,z)=>Math.hypot(x-s.x,z-s.z)<10);
 const model=entities.get("park-vehicle:"+s.id).g;
 assert.deepEqual(model.position.toArray(),[pose.x,pose.y,pose.z]);
 assert.deepEqual(entities.get("park-queue-target").g.position.toArray(),[target.x,target.y,target.z]);
 assert.ok(entities.get("park-guest:near"));assert.ok(!entities.get("park-guest:away-0"));
 const expected=parkRideMechanism(s.id,s,progress);
 assert.ok(park.children.some(g=>g.isGroup&&Math.abs(g.rotation.z-expected.angle)<1e-9));
 park.dispose();
});
