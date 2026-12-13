import test from "node:test";
import assert from "node:assert/strict";
import {prepareWorldAssets,applyAssetEdit} from "../rpg/script/world-assets.js";
import {canOccupy,nearestObject} from "../rpg/script/world.js";
import {objectFootprint} from "../rpg/script/world-object-collision.js";
import {buildingFrame} from "../rpg/script/asset-rotation.js";
import {ARCADE_DIVIDER_ROW,ARCADE_DIVIDER_DOORS,BOWLING_LOBBY_START,PRIZE_COUNTER_BACK,arcadeGlassDoorFrame,arcadeGlassDoorOpening,arcadeGlassLeafOffset} from "../rpg/script/arcade-divider-layout.js";
import {ThreeWorld} from "../rpg/script/world-view-3d.js";
import {CEILING_HEIGHT} from "../rpg/script/interior-shell-3d.js";

function arcade(){
 const w={id:"outside",tileSize:48,tiles:Array.from({length:30},()=>"G".repeat(35)),buildings:[],portals:[],objects:[],enemySpawns:[],items:{},interiors:{},mineSites:[],returnPoints:{},trees:new Map(),rocks:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",elevationAt:()=>0};
 prepareWorldAssets(w);
 assert.ok(applyAssetEdit(w,{uid:"test-arcade",kind:"building",action:"place",id:"archery-range",x:12,y:10,rotation:0}));
 return w.interiors["archery-range-test-arcade"];
}

test("the new center wall blocks direct arcade-to-lane access, but both side entrances stay usable",()=>{
 const w=arcade(),t=w.tileSize;
 for(let x=12;x<=21;x++){
  assert.equal(w.tiles[ARCADE_DIVIDER_ROW][x],"#");
  assert.equal(w.tiles[BOWLING_LOBBY_START][x],".");
  assert.equal(canOccupy(w,(x+.5)*t,(ARCADE_DIVIDER_ROW+.5)*t,11),false);
 }
 for(const [left,right] of ARCADE_DIVIDER_DOORS){
  const x=(left+right+1)/2;
  for(let z=ARCADE_DIVIDER_ROW-.25;z<=BOWLING_LOBBY_START+.6;z+=.10)assert.ok(canOccupy(w,x*t,z*t,11),"clear approach at "+x+","+z);
 }
 assert.ok(w.portals.some(p=>p.target.endsWith("-bar")));
 assert.equal(w.objects.filter(o=>o.type==="bowling-rack").length,12);
});

test("the prize counter's back is flush and its front remains reachable from the arcade",()=>{
 const w=arcade(),t=w.tileSize,o=w.objects.find(o=>o.type==="arcade-prizes"),frame=buildingFrame({x:o.x,y:o.y,width:1,height:1,rotation:o.rotation});
 const [backX,backZ]=frame.toWorld(frame.cx,frame.cz-PRIZE_COUNTER_BACK);
 assert.equal(backX,frame.cx);
 assert.ok(Math.abs(backZ-ARCADE_DIVIDER_ROW)<1e-9);
 const [frontX,frontZ]=frame.toWorld(frame.cx,frame.cz+1.10);
 const p={x:frontX*t,y:frontZ*t,facing:"down"};
 assert.ok(frontZ<frame.cz);
 assert.equal(canOccupy(w,p.x,p.y,11),true);
 assert.equal(nearestObject(w,p),o);
 const box=objectFootprint(o);
 assert.equal(canOccupy(w,box.x*t,box.y*t,11),false);
});

test("bowling rugs clear the divider and doorway headers reach the ceiling without filling the walk-through",()=>{
 const rows=[],signs=[],doors=[];
 ThreeWorld.prototype.buildBowlingCenter.call({height:()=>0,add:(...a)=>rows.push(a),shopSign:(...args)=>signs.push(args),addArcadeGlassDoor:(frame)=>doors.push(frame)}, {objects:[]}, "first");
 const mats=rows.filter(a=>a[1]===0x74566a),headers=rows.filter(a=>a[1]===0x353d65);
 assert.equal(mats.length,2);
 assert.ok(mats.every(a=>a[4]-a[7]/2>=BOWLING_LOBBY_START));
 assert.equal(headers.length,2);
 assert.deepEqual(doors,ARCADE_DIVIDER_DOORS.map(pair=>arcadeGlassDoorFrame(...pair)));
 assert.ok(headers.every(a=>a[3]-a[6]/2>2&&Math.abs(a[3]+a[6]/2-CEILING_HEIGHT)<1e-9));
 assert.equal(signs.filter(a=>a[0]==="STARLIGHT LANES"&&a[7]?.r===2&&a[3]<ARCADE_DIVIDER_ROW).length,2);
});

test("glass doors close when empty and pocket both leaves before the player reaches either side",()=>{
 for(const [left,right] of ARCADE_DIVIDER_DOORS){
  const frame=arcadeGlassDoorFrame(left,right);
  assert.equal(arcadeGlassDoorOpening(frame,frame.x,frame.z-5),0);
  assert.equal(arcadeGlassDoorOpening(frame,16.5,frame.z),0,"not triggered from the prize counter");
  for(const direction of [-1,1]){
   assert.equal(arcadeGlassDoorOpening(frame,frame.x+1.05,frame.z+1.1*direction),1);
   const easing=arcadeGlassDoorOpening(frame,frame.x,frame.z+2.2*direction);
   assert.ok(easing>0&&easing<1);
  }
  for(const side of [-1,1]){
   const closed=Math.abs(arcadeGlassLeafOffset(frame,side,0));
   const open=Math.abs(arcadeGlassLeafOffset(frame,side,1));
   assert.ok(closed+frame.leafWidth/2<frame.width/2);
   assert.ok(open-frame.leafWidth/2>frame.width/2);
  }
 }
});
