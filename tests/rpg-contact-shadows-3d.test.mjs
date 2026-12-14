import test from "node:test";import assert from "node:assert/strict";import {shadowAlpha,shadowPose,positionContactShadow} from "../rpg/script/contact-shadows-3d.js";
test("contact shadows fade outward and adapt to jump height",()=>{assert.equal(shadowAlpha(.5,.5),255);assert.equal(shadowAlpha(0,0),0);assert.equal(shadowAlpha(0,.5),0);assert.ok(shadowAlpha(.75,.5)<255);assert.ok(shadowPose(.5).opacity<shadowPose().opacity);assert.ok(shadowPose(.5).width>shadowPose().width);assert.ok(shadowPose(0,true).width>shadowPose().width);});
test("contact shadow conforms to terrain instead of following airborne character",()=>{const data=[[-.5,0,-.5],[.5,0,.5]],a={count:2,getX:i=>data[i][0],getZ:i=>data[i][2],setY:(i,y)=>data[i][1]=y};const mesh={position:{set(...v){this.v=v}},scale:{set(...v){this.v=v}},geometry:{attributes:{position:a}},material:{}};positionContactShadow(mesh,2,3,(x,z)=>x+z*.5,.5);assert.deepEqual(mesh.position.v,[2,3.5,3]);assert.ok(data[0][1]<0&&data[1][1]>0);assert.ok(mesh.material.opacity<.42);assert.ok(a.needsUpdate);});
test("unchanged terrain and actor pose reuse contact geometry; movement and edits invalidate it",()=>{
 let samples=0; const scene={tiles:["G"],terrainRevision:0},height=(x,z)=>{samples++;return x+z;};
 const attrs={count:2,getX:i=>i-.5,getZ:i=>i-.5,setY(){}};
 const mesh={userData:{},position:{set(){}},scale:{set(){}},material:{},geometry:{attributes:{position:attrs}}};
 const draw=(x=2,bob=0)=>positionContactShadow(mesh,x,3,height,bob,false,false,scene,x+3);
 assert.equal(draw(),true);assert.equal(samples,2);assert.equal(draw(),false);assert.equal(samples,2);
 assert.equal(draw(2.1),true);assert.equal(draw(2.1,.5),true);
 scene.terrainRevision++;assert.equal(draw(2.1,.5),true);
 scene.tiles=["P"];assert.equal(draw(2.1,.5),true);
});
