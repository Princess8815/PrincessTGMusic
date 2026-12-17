import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../rpg/vendor/three/three.module.min.js";
import {addFirstPersonHand,addCompactRightHand,handBodyGeometry,leftHandPose,rightHandPose,syncLeftHand} from "../rpg/script/first-person-hands-3d.js";

class Group{constructor(){this.children=[];this.position={set:(...v)=>this.xyz=v};this.rotation={set:(...v)=>this.angles=v};}add(o){o.removeFromParent();o.parent=this;this.children.push(o);}removeFromParent(){if(this.parent){this.parent.children=this.parent.children.filter(o=>o!==this);this.parent=null;}}traverse(f){f(this);for(const c of this.children)c.traverse(f);}}

test("left hand, supply and shield share the grip and never duplicate",()=>{
 const view={T:{Group},hand:new Group()},appearance={skin:"#e991b4",gear:{}},shrimp={id:"cooked_shrimp"},shield={id:"steel_shield"};
 const build=(g)=>g.add(new Group()),calls=[build,build,build];
 const a=syncLeftHand(view,appearance,shrimp,null,{},true,...calls);
 assert.equal(a.parent,view.hand);assert.equal(a.children.length,2);assert.deepEqual(a.children[1].xyz,[.01,-.07,.015]);assert.deepEqual(a.children[1].angles,[0,-.12,.10]);
 const b=syncLeftHand(view,appearance,shrimp,null,{handY:.03},true,...calls);
 assert.equal(a,b);assert.ok(b.xyz[1]>-.49);
 const c=syncLeftHand(view,appearance,null,shield,{},false,...calls);
 assert.notEqual(c,a);assert.equal(c.children.length,2);assert.equal(view.hand.children.length,1);assert.equal(a.parent,null);
 const d=syncLeftHand(view,appearance,null,null,{},false,...calls);
 assert.equal(d.children.length,1);assert.ok(d.xyz[1]<c.xyz[1]);assert.equal(view.hand.children.length,1);assert.ok(leftHandPose({},true).x<0);
});

test("wrist and palm share the same mesh and vertices across the cuff",()=>{
 for(const occupied of [false,true]){
  const geometry=handBodyGeometry(THREE,"right",occupied),ids=geometry.index.array,[body,glove]=geometry.groups;
  const a=new Set(ids.slice(body.start,body.count)),b=new Set(ids.slice(glove.start));
  const seam=[...a].filter(x=>b.has(x));
  assert.equal(seam.length,16,"one joined ring, not overlapping wrist meshes");
  assert.equal(body.count+glove.count,ids.length);
  const pos=geometry.attributes.position,norm=geometry.attributes.normal;
  assert.ok(norm.getX(16*5)>.55,"surface normals point out of the right side");
  assert.ok(pos.getX(16*5)-pos.getX(16*5+8)<pos.getX(16*7)-pos.getX(16*7+8),"wrist is narrower than the palm");
 }
});

test("the shield hand keeps its bare mesh and finger placement when gloved",()=>{
 const skin=0xf392b2,glove={id:"bronze_gloves"};
 const view={T:THREE,material:(color,finish)=>Object.assign(new THREE.MeshBasicMaterial({color}),{name:finish}),
  piece:(group,type,c,x,y,z,w,h,d,ry,rz,finish)=>{
   const mesh=new THREE.Mesh(new THREE.SphereGeometry(1),view.material(c,finish));mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.rotation.y=ry;mesh.rotation.z=rz;group.add(mesh);return mesh;
  }};
 for(const occupied of [false,true]){
  const side="left";
  const bare=new THREE.Group(),geared=new THREE.Group();
  const body=addFirstPersonHand(view,bare,skin,null,side,occupied),covered=addFirstPersonHand(view,geared,skin,glove,side,occupied);
  assert.equal(body.geometry,covered.geometry);
  assert.equal(geared.children.length,bare.children.length);
  assert.equal(covered.material[0].color.getHex(),skin);
  assert.notEqual(covered.material[1].color.getHex(),skin);
  assert.equal(covered.material[1].name,"metal");
  assert.ok(geared.children.slice(1).every(f=>f.material.color.getHex()!==skin));
  assert.deepEqual(geared.children.map(f=>[f.position.toArray(),f.scale.toArray(),f.rotation.toArray()]),bare.children.map(f=>[f.position.toArray(),f.scale.toArray(),f.rotation.toArray()]));
 }
});

test("every glove uses the same compact palm, three fingers and thumb without an arm",()=>{
 const view={piece:(group,type,tint,x,y,z,w,h,d,ry,rz,finish)=>group.push({type,tint,shape:[x,y,z,w,h,d,ry,rz],finish})};
 const skin=0xf392b2,items=JSON.parse(readFileSync(new URL("../rpg/json/items.json",import.meta.url),"utf8"));
 const gloves=Object.entries(items).filter(([,item])=>item.equipmentSlot==="gloves").map(([id,item])=>({...item,id}));
 assert.ok(gloves.length>=16);
 const shape=rows=>rows.map(row=>[row.type,row.shape]);
 for(const bow of [false,true])for(const occupied of [false,true]){
  const bare=[];addCompactRightHand(view,bare,skin,null,bow,occupied);
  assert.equal(bare.length,5);
  const y=bow?-.035:-.12;
  assert.deepEqual(bare[0].shape,[0,y,.035,.17,.20,.18,0,0]);
  assert.ok(bare.slice(1).every(row=>row.shape[1]>y&&row.shape[4]<.08));
  for(const glove of gloves){
   const geared=[];addCompactRightHand(view,geared,skin,glove,bow,occupied);
   assert.deepEqual(shape(geared),shape(bare),glove.id);
   assert.ok(geared.every(part=>part.tint!==skin&&part.finish!=="skin"),glove.id);
  }
 }
 assert.equal(rightHandPose({},true).y,-.19);
});
