import {createThemePark} from "../rpg/script/theme-park-world.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {PARK_RIDES,parkRideMechanism,parkRidePose,AXOLOTL_SLIDE} from "../rpg/script/theme-park-rides.js";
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

test("midway stalls have ground-aligned physical props and no rebuild while playing",()=>{
 const {scene,view}=fixture();
 scene.objects=[
  {id:"park-game-ring-toss",gameId:"ring-toss",type:"park-game",x:10,y:20},
  {id:"park-game-water-race",gameId:"water-race",type:"park-game",x:15,y:20},
  {id:"park-game-lanterns",gameId:"lanterns",type:"park-game",x:20,y:20}
 ];
 view.height=()=>.24;
 const art=buildThemePark3D(view,scene),p={x:10*32,y:20*32};
 const booth=(id)=>art.getObjectByName("midway:"+id);
 const jet=booth("water-race"),ring=booth("ring-toss"),lights=booth("lanterns");
 assert.deepEqual(ring.position.toArray(),[10.5,.24,20.5]);
 const find=(g,name)=>g.getObjectByName(name);
 assert.equal(find(jet,"water stream").visible,false);
 const tick=(boothId,round,time=2,extra={})=>{
  p.parkMidwayView=round?{boothId:"park-game-"+boothId,gameId:boothId,round,...extra}:null;
  updateThemePark3D(view,scene,p,time,()=>true);
 };
 const before=find(jet,"player float").position.x;
 tick("water-race",{progress:80,rival:40,aim:.61},2,{jetTarget:.6});
 assert.ok(find(jet,"water stream").visible);
 assert.ok(find(jet,"player float").position.x>find(jet,"rival float").position.x);
 assert.ok(find(jet,"player float").position.x>before);
 assert.ok(Math.abs(find(jet,"water jet target").position.x-.186)<1e-9);
 tick("lanterns",{target:3,selected:1});
 assert.equal(find(jet,"water stream").visible,false);
 assert.equal(find(lights,"lantern 3").visible,false);
 assert.equal(find(lights,"lantern 4").visible,true);
 assert.equal(find(lights,"lantern selected").position.x,-.42);
 const thrown={at:2000,aim:.66,power:.6,points:10};
 tick("ring-toss",{lastThrow:thrown},2,{track:{aim:.3,aimTarget:.55,power:.72,powerTarget:.51}});
 const mesh=find(ring,"thrown ring"),start=mesh.position.clone();
 tick("ring-toss",{lastThrow:thrown},2.3);
 assert.ok(mesh.visible&&mesh.position.z<start.z&&mesh.position.y>start.y);
 assert.equal(find(lights,"lantern 4").visible,false);
 assert.equal(buildThemePark3D(view,scene),art);
 art.dispose();
});

test("Boardwalk garden rails and planting are built at real tile-space boundaries",()=>{
 const {view}=fixture(),scene=createThemePark({tileSize:32}),root=buildThemePark3D(view,scene);
 const rail=scene.parkDecor.find(d=>d.kind==="park-curb"&&d.length>4);
 const bed=scene.parkDecor.find(d=>d.kind==="flower-bed");
 const fits=(x,y,z,w)=>{
  const mat=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion();
  return root.children.some(mesh=>{
   if(!mesh.isInstancedMesh)return false;
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat);mat.decompose(pos,rot,scale);
    if(pos.distanceTo(new T.Vector3(x,y,z))<.001&&Math.abs(scale.x-w)<.001)return true;
   }
   return false;
  });
 };
 assert.ok(fits(rail.x,.061,rail.z,rail.length));
 assert.ok(fits(bed.x,.07,bed.z,1.78));
 root.dispose();
});

test("the Law Garden fountain animates real water, koi and winged wildlife without rebuilding the scene",()=>{
 const {view}=fixture(),scene=createThemePark({tileSize:32}),root=buildThemePark3D(view,scene);
 const koi=root.getObjectByName("garden koi 1"),butterfly=root.getObjectByName("garden butterfly 1");
 const bird=root.getObjectByName("garden songbird 1"),spray=root.getObjectByName("falling fountain spray");
 assert.ok(bird&&spray.isInstancedMesh&&spray.count>=90);
 const before={fish:koi.position.clone(),wings:butterfly.children[1].rotation.z,water:spray.instanceMatrix.array.slice()};
 updateThemePark3D(view,scene,{x:10*32,y:68*32},1.87,()=>true);
 assert.ok(before.fish.distanceTo(koi.position)>.05);
 assert.notEqual(butterfly.children[1].rotation.z,before.wings);
 assert.notDeepEqual(spray.instanceMatrix.array,before.water);
 assert.equal(buildThemePark3D(view,scene),root);
 updateThemePark3D(view,scene,{x:75*32,y:15*32},12,()=>true);
 assert.equal(butterfly.visible,false);
 root.dispose();
});

test("SlideWheel renders a two-sided enclosed tube rotating with the raft and follows translated stations",()=>{
 const {scene,view,entities}=fixture(),s=scene.parkStations.find(s=>s.id===AXOLOTL_SLIDE.id);
 s.yaw=.38;
 const root=buildThemePark3D(view,scene),mesh=root.getObjectByName("Axolotl wheel · enclosed raft flume");
 assert.ok(mesh?.isMesh);assert.equal(mesh.material.side,T.DoubleSide);
 const rotor=mesh.parent,progress=.43,pose=parkRidePose(s.id,s,progress,-1),m=parkRideMechanism(s.id,s,progress);
 updateThemePark3D(view,scene,{x:s.x*32,y:s.z*32,parkRideView:{vehicles:[{rideId:s.id,station:s,progress,pose}]}},3,()=>true);
 rotor.updateMatrixWorld(true);
 assert.ok(Math.abs(rotor.rotation.z-m.angle)<1e-9);
 assert.ok(Math.abs(rotor.rotation.y-s.yaw)<1e-9);
 const draft=entities.get("park-vehicle:"+s.id).g.position;
 assert.deepEqual(draft.toArray(),[pose.x,pose.y,pose.z]);
 const pts=mesh.geometry.attributes.position,n=mesh.geometry.parameters.radialSegments+1;
 let best=Infinity;
 for(let i=0;i<pts.count;i+=n){
  const center=new T.Vector3();
  for(let j=0;j<n-1;j++)center.add(new T.Vector3().fromBufferAttribute(pts,i+j));
  mesh.localToWorld(center.divideScalar(n-1));best=Math.min(best,draft.distanceTo(center));
 }
 assert.ok(best<.45,"centerline drift: "+best);
 root.dispose();
});
