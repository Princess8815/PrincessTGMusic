import test from "node:test";
import assert from "node:assert/strict";
import {BUTTON,stickVector,movementDirections,navDirection,nextSpatial} from "../rpg/script/gamepad-controls.js";
import {cameraPose,CAMERA_MODES} from "../rpg/script/world-view-3d.js";
test("standard controller mapping and radial stick dead zone",()=>{
 assert.equal(BUTTON.rt,7);assert.equal(BUTTON.lt,6);assert.equal(BUTTON.a,0);assert.equal(BUTTON.y,3);
 assert.deepEqual(stickVector(.1,.1),[0,0]);assert.deepEqual(stickVector(1,0),[1,0]);
});
test("eight direction walking and camera-relative heading",()=>{
 for(const [x,y,d] of [[1,0,["d"]],[1,1,["d","s"]],[0,1,["s"]],[-1,1,["a","s"]],[-1,0,["a"]],[-1,-1,["a","w"]],[0,-1,["w"]],[1,-1,["d","w"]]])assert.deepEqual(movementDirections(x,y),d);
 assert.deepEqual(movementDirections(0,0),[]);assert.deepEqual(movementDirections(0,-1,Math.PI/2),["d"]);assert.deepEqual(movementDirections(0,-1,Math.PI),["s"]);
});
test("focus navigation chooses neighboring buttons instead of wrapping or scrolling",()=>{
 const rects=[{x:0,y:0},{x:40,y:0},{x:4,y:50}];
 assert.equal(nextSpatial(rects,0,1,0),1);assert.equal(nextSpatial(rects,0,0,1),2);assert.equal(nextSpatial(rects,0,-1,0),-1);
 assert.deepEqual(navDirection(.9,.4),[1,0]);assert.equal(navDirection(.1,.1),null);
});
test("3D camera poses maintain forward, rear and overhead perspectives",()=>{
 assert.deepEqual(CAMERA_MODES,["classic","top","third","first"]);
 const f=cameraPose("first",0,0,3,2,5),t=cameraPose("third",0,0,3,2,5),top=cameraPose("top",0,0,3,2,5);
 assert.deepEqual(f.position,[3,3.05,5]);assert.ok(f.target[2]<5);assert.ok(t.position[2]>5&&t.position[1]>2);assert.ok(top.position[1]>t.position[1]);
 assert.ok(cameraPose("first",Math.PI/2,0,3,2,5).target[0]>3);
});
