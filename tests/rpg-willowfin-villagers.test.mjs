import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {WillowfinTutorial,restoreTutorial} from "../rpg/script/willowfin-tutorial.js";
import {introductionLines,WILLOWFIN_INTROS} from "../rpg/script/willowfin-introductions.js";
import {buildRig,applyGait,gaitPose} from "../rpg/script/character-rig-3d.js";
import * as T from "../rpg/vendor/three/three.module.min.js";
const map=JSON.parse(readFileSync(new URL("../rpg/json/maps/willowfin.json",import.meta.url),"utf8"));
const villagers=["glimmer","nebble"].map(id=>map.objects.find(o=>o.id===id));
test("both introduced villagers have clear map placements, distinct bodies, and their own dialogue",()=>{
 assert.deepEqual(villagers.map(o=>o.bodyModel),["glimmer","nebble"]);
 for(const o of villagers){assert.equal(o.type,"npc");assert.equal(map.tiles[o.y][o.x],"G");assert.equal(introductionLines(o)[0].portrait,o);assert.equal(introductionLines(o).length,3);}
 assert.notEqual(WILLOWFIN_INTROS.glimmer[0],WILLOWFIN_INTROS.nebble[0]);
});
test("the fifth introduction only credits a finished dialogue, once",()=>{
 const state=restoreTutorial({version:2,stage:"introductions",met:["a","b","c","d"]});
 let finish;const tutorial={stage:"introductions",state,game:{notify(){}},dirty(){},setStage(stage){state.stage=stage;this.stage=stage;},show(){return false;}};
 const introduce=()=>WillowfinTutorial.prototype.introduce.call(tutorial,villagers[0]);
 assert.equal(introduce(),false);assert.equal(state.met.length,4);
 tutorial.show=(_lines,done)=>{finish=done;return true;};
 assert.equal(introduce(),true);assert.equal(state.met.length,4);
 finish();finish();assert.equal(state.met.length,5);assert.equal(state.stage,"villageDone");assert.equal(introduce(),false);
});
test("the three reference bodies use distinct animated head, gill, leg, and tail meshes",()=>{
 const geometry=new T.SphereGeometry(.5,6,5);
 function build(a){return buildRig(T,new T.Group(),(g,k,color,x,y,z,w,h,d,ry,rz)=>{const m=new T.Mesh(geometry);m.position.set(x,y,z);m.scale.set(w,h,d);m.userData.color=color;m.rotation.set(0,ry,rz);g.add(m);return m;},a,()=>{});}
 const looks=[...villagers,{bodyModel:"coralie",skin:"#ff947d",gills:"#ec6153",belly:"#ffe0c4",eyeColor:"#812a43"}];
 const rigs=looks.map(o=>build({...o,skin:new T.Color(o.skin).getHex(),gill:new T.Color(o.gills).getHex(),belly:new T.Color(o.belly).getHex(),eye:new T.Color(o.eyeColor).getHex()}));
 const silhouettes=rigs.map(r=>r.head.children.find(o=>o.isMesh).scale.toArray().join(","));
 assert.equal(new Set(silhouettes).size,3);
 for(const r of rigs){
  assert(r.tail.children.length>=4&&r.leftGill.children.length>=12&&r.leftKnee.children.length>=3);
  const zero=r.tail.rotation.y;applyGait(r,gaitPose(1,1,2));assert.notEqual(r.tail.rotation.y,zero);assert.notEqual(r.leftLeg.rotation.x,0);assert.notEqual(r.leftGill.rotation.z,0);
 }
});
