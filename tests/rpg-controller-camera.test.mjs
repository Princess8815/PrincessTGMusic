import test from "node:test";
import assert from "node:assert/strict";
import {BUTTON,stickVector,movementDirections,navDirection,nextSpatial,nextMenuTab,MENU_TABS} from "../rpg/script/gamepad-controls.js";
import {cameraPose,CAMERA_MODES,DEFAULT_CAMERA_MODE,normalizeCameraMode,nextPerspective,cameraFacing,ThreeWorld} from "../rpg/script/world-view-3d.js";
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
test("3D camera poses maintain first-person and third-person perspectives",()=>{
 assert.deepEqual(CAMERA_MODES,["first","third"]);assert.equal(DEFAULT_CAMERA_MODE,"first");
 for(const saved of [null,undefined,"top","classic","unknown"])assert.equal(normalizeCameraMode(saved),"first");assert.equal(normalizeCameraMode("third"),"third");
 const f=cameraPose("first",0,0,3,2,5),t=cameraPose("third",0,0,3,2,5),top=cameraPose("top",0,0,3,2,5);
 assert.deepEqual(f.position,[3,3.05,5]);assert.ok(f.target[2]<5);assert.ok(t.position[2]>5&&t.position[1]>2);assert.ok(top.position[1]>t.position[1]);
 assert.ok(cameraPose("first",Math.PI/2,0,3,2,5).target[0]>3);
});

test("camera cycling excludes legacy fallback and keeps movement orientation",()=>{assert.equal(nextPerspective("top"),"first");assert.equal(nextPerspective("third"),"first");assert.equal(nextPerspective("first"),"third");assert.equal(nextPerspective("classic"),"first");assert.equal(cameraFacing(0),"up");assert.equal(cameraFacing(Math.PI/2),"right");assert.equal(cameraFacing(Math.PI),"down");assert.equal(cameraFacing(-Math.PI/2),"left");});
test("visible menu tabs and bumper rotation share an ordered registry",()=>{assert.equal(MENU_TABS.length,8);assert.equal(nextMenuTab("map-dialog",1),"inventory-dialog");assert.equal(nextMenuTab("map-dialog",-1),"options-dialog");assert.equal(nextMenuTab("options-dialog",1),"map-dialog");assert.equal(nextMenuTab("weather-dialog",1),"service-dialog");});

test("viewport sizing never overwrites the terrain elevation method",()=>{const v=Object.create(ThreeWorld.prototype);v.T={Vector3:class{},Color:class{lerp(){return this}}};v.renderer={setPixelRatio(){},setSize(){},render(){},shadowMap:{needsUpdate:false}};v.show=()=>{};v.buildTiles=()=>{};v.updateEntities=()=>{};v.terrain=()=>{};v.updateFarmMarkers=()=>{};v.frameStats={scale:1};v.furnaceLight={};v.mineLights=[];v.campfires={update(){}};v.surface={};v.orthographic={position:{set(){}},lookAt(){},updateProjectionMatrix(){}};v.scene={background:{copy(){}},fog:{color:{copy(){}}}};v.ambient={};v.sun={color:{set(){}},target:{position:{set(){}}},position:{set(){}}};v.surface={clock:{value:0},wind:{value:0},player:{value:{set(){}}}};v.rain={};const w={id:"outside",tileSize:48,elevationAt:()=>2};const p={x:24,y:24};v.draw(w,p,1,{minutes:720,condition:"Clear"},0,"top",0,0,800,600,1);assert.equal(v.height(w,0,0),.88);assert.equal(v.viewportHeight,600);v.draw(w,p,2,{minutes:720,condition:"Clear"},0,"top",0,0,1200,800,1);assert.equal(v.height(w,0,0),.88);assert.equal(v.viewportHeight,800);});

test("removed camera preferences cannot be selected by the runtime",()=>{const v=Object.create(ThreeWorld.prototype);assert.ok(!CAMERA_MODES.includes("top"));assert.ok(!CAMERA_MODES.includes("classic"));assert.equal(nextPerspective("first"),"third");assert.equal(normalizeCameraMode("top"),"first");});
