import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as THREE from "../rpg/vendor/three/three.module.min.js";
import {BUTTON,stickVector,movementDirections,navDirection,nextSpatial,pauseGridStep,GamepadControls,nextMenuTab,MENU_TABS} from "../rpg/script/gamepad-controls.js";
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
test("visible menu tabs and bumper rotation share an ordered registry",()=>{
 const expected=["map-dialog","inventory-dialog","skills-dialog","quest-dialog","achievements-dialog","messages-dialog","weather-dialog","service-dialog","combat-settings-dialog","rpg-wiki-dialog","options-dialog"];
 assert.deepEqual(MENU_TABS.map(([id])=>id),expected);
 const html=readFileSync(new URL("../rpg/index.html",import.meta.url),"utf8");
 for(const [i,[id,opener]] of MENU_TABS.entries()){
  assert.ok(html.includes(`id="${id}"`),`missing tab panel ${id}`);
  assert.ok(html.includes(`id="${opener}"`),`missing tab opener ${opener}`);
  assert.equal(nextMenuTab(id,1),expected[(i+1)%expected.length]);
  assert.equal(nextMenuTab(id,-1),expected[(i+expected.length-1)%expected.length]);
 }
});

test("viewport sizing never overwrites the terrain elevation method",()=>{
 const v=Object.create(ThreeWorld.prototype), sizes=[], w={id:"outside",tileSize:48,elevationAt:()=>2};
 Object.assign(v,{
  T:THREE, entities:new Map(), sceneCaches:new Map(), cacheFields:["staticRoot","terrainRoot","doorRoot","signRoot","doorPanels","signMaterials","terrainChunks"],
  renderer:{setPixelRatio(){},setSize(w,h){sizes.push([w,h]);},render(){},shadowMap:{}},
  orthographic:new THREE.OrthographicCamera(),scene:new THREE.Scene(),
  ambient:new THREE.HemisphereLight(),sun:new THREE.DirectionalLight(),
  staticRoot:new THREE.Group(),terrainRoot:new THREE.Group(),doorRoot:new THREE.Group(),signRoot:new THREE.Group(),
  hand:new THREE.Group(),rain:{},frameStats:{scale:1},furnaceLight:{},mineLights:[],
  campfires:{update(){}},surface:{clock:{value:0},wind:{value:0},player:{value:new THREE.Vector3()},skyTint:{value:new THREE.Color()}}
 });
 v.scene.background=new THREE.Color();v.scene.fog=new THREE.Fog(0,1,2);
 // Keep the real viewport, camera, terrain height and scene-cache paths; skip mesh work.
 for(const method of ["show","buildTiles","updateEntities","terrain","updateFarmMarkers","updateAttractScreens","updateBallMachines","updateLightMachines","updateArcadeSurface","updateHallVisuals","updatePusherVisuals","updateLiveTrains","renderDoorPortal"])v[method]=()=>{};
 const p={x:24,y:24},weather={minutes:720,condition:"Clear"},terrainHeight=v.height;
 for(const [time,width,height] of [[1,800,600],[2,1200,800]]){
  v.draw(w,p,time,weather,0,"top",0,0,width,height,1);
  assert.equal(v.height,terrainHeight);
  assert.ok(v.surface.skyTint.value.equals(v.scene.fog.color));
  assert.equal(v.height(w,0,0),.88);
  assert.equal(v.viewportWidth,width);
  assert.equal(v.viewportHeight,height);
 }
 assert.deepEqual(sizes,[[800,600],[1200,800]]);
});

test("removed camera preferences cannot be selected by the runtime",()=>{assert.ok(!CAMERA_MODES.includes("top"));assert.ok(!CAMERA_MODES.includes("classic"));assert.equal(nextPerspective("first"),"third");assert.equal(normalizeCameraMode("top"),"first");});

test("pause navigation stays in the visible row and goes vertically to the nearest row",()=>{
 const box=(left,top,width)=>({left,top,right:left+width,bottom:top+40});
 const controls=[box(0,0,100),box(110,0,100),box(220,0,100),box(0,50,155),box(165,50,155)]
  .map(rect=>({getBoundingClientRect:()=>rect}));
 const pad={focus:controls[4],candidates:()=>controls,setFocus(control){this.focus=control;}};
 const step=(dx,dy)=>GamepadControls.prototype.navigate.call(pad,{id:"rpg-game-actions"},dx,dy);
 step(-1,0);assert.equal(pad.focus,controls[3]); // Resume -> Main Menu
 step(-1,0);assert.equal(pad.focus,controls[3]); // no diagonal escape
 step(1,0);assert.equal(pad.focus,controls[4]); // Main Menu -> Resume
 step(1,0);assert.equal(pad.focus,controls[4]); // no jump to a button above right
 step(0,-1);assert.equal(pad.focus,controls[2]);
 step(0,1);assert.equal(pad.focus,controls[4]);
 assert.equal(pauseGridStep([box(0,0,50),box(80,50,50)],1,-1,0),-1);
});

test("up from the first portable recipe row focuses Fletching, not search or menu tabs",()=>{
 const item=(key,x,y)=>({dataset:{controllerKey:key},tagName:"BUTTON",matches:s=>s.includes("production-recipe")&&key.startsWith("production-recipe:"),getBoundingClientRect:()=>({left:x,top:y,right:x+40,bottom:y+20,width:40,height:20})});
 const tab=item("production-tab:fletching",45,5),search=item("search",5,30);
 const boots=item("production-recipe:leather_boots",5,55),handle=item("production-recipe:wooden_handle",55,55),bag=item("production-recipe:seed_bag",55,90);
 const root={id:"service-dialog",dataset:{station:"portable"},matches:()=>false};
 const pad=Object.assign(Object.create(GamepadControls.prototype),{
  focus:boots,candidates:()=>[tab,search,boots,handle,bag],setFocus(el){this.focus=el;}
 });
 pad.navigate(root,0,-1);assert.equal(pad.focus,tab);
 pad.focus=bag;pad.navigate(root,0,-1);assert.equal(pad.focus,handle);
 pad.navigate(root,0,-1);assert.equal(pad.focus,tab);
});
