import test from "node:test";import assert from "node:assert/strict";import {mouseAction,mouseLookDelta,DesktopMouse} from "../rpg/script/desktop-mouse.js";
test("desktop mouse buttons map to gameplay actions",()=>{assert.equal(mouseAction(0),"interact");assert.equal(mouseAction(2),"use");assert.equal(mouseAction(1),null);assert.deepEqual(mouseLookDelta(10,20),{yaw:.06,pitch:-.1});assert.deepEqual(mouseLookDelta(NaN,NaN),{yaw:0,pitch:-0});});
test("mouse gameplay is disabled during loading, dialogs, and developer mode",()=>{const m=Object.create(DesktopMouse.prototype),g={active:true,world:{},player:{},loading:{hidden:true},paused:()=>false,developer:{active:false,busy:false}};m.g=g;assert.ok(m.enabled());g.loading.hidden=false;assert.equal(m.enabled(),false);g.loading.hidden=true;g.developer.active=true;assert.equal(m.enabled(),false);g.developer.active=false;g.paused=()=>true;assert.equal(m.enabled(),false);});

function mouseFixture(cameraAvailable){
 const m=Object.create(DesktopMouse.prototype),calls=[];
 m.canvas={};
 m.doc={pointerLockElement:null};
 m.g={
  active:true,world:{},player:{facing:"down"},loading:{hidden:true},paused:()=>false,
  mobile:{inputKind:"keyboard",mouseSensitivity:1},
  renderer:{cameraAvailable,firstPersonActive:cameraAvailable,cameraFacing:()=>"up",mouseLook:(x,y)=>calls.push(["look",x,y])},
  beginInteraction:source=>calls.push(["interact",source]),useHotbar:()=>calls.push(["use"])
 };
 return {m,calls,event:(button=0)=>({pointerType:"mouse",button,target:m.canvas,movementX:10,movementY:20,preventDefault(){}})};
}

test("mouse clicks still interact when the 3D camera is unavailable",()=>{
 const {m,calls,event}=mouseFixture(false);
 m.down(event());m.down(event(2));m.move(event());
 assert.deepEqual(calls,[["interact","mouse"],["use"]]);
 m.g.developer={active:true};m.down(event());
 assert.equal(calls.length,2);
});

test("3D mouse look and interaction only work while the cursor is captured",()=>{
 const {m,calls,event}=mouseFixture(true);
 m.capture=()=>calls.push(["capture"]);
 m.move(event());m.down(event(2));m.down(event());
 assert.deepEqual(calls,[["capture"]]);
 m.doc.pointerLockElement=m.canvas;
 m.down(event());m.down(event(2));m.move(event());
 assert.deepEqual(calls,[["capture"],["interact","mouse"],["use"],["look",.06,-.1]]);
 assert.equal(m.g.player.facing,"up");
 m.cursorMode=true;
 m.down(event());m.move(event());
 assert.equal(calls.length,4);
});
