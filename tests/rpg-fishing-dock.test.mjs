import test from "node:test";
import assert from "node:assert/strict";
import {onFishingDock,fishingDockPlan,fishingDockWater,drawFishingDock} from "../rpg/script/fishing-dock.js";
import {groundHeight,walkHeight,slopeAt} from "../rpg/script/landscape-3d.js";
import {canOccupy,tileAt,terrainAt} from "../rpg/script/world.js";
import {nearbyWater} from "../rpg/script/geography.js";
const t=48,tile=(x,z)=>z<68?"W":z===68&&x>=11&&x<13?"B":z===68?"W":"@";
const w={id:"outside",tileSize:t,regions:[],objects:[],tiles:[],visualTile:tile,streamGroundTile:tile,elevationAt:()=>4,waterModel:{sample:(x,z)=>z<69?{edge:.5,height:.04,depth:.55}:null,bed:(x,z,h)=>z<69?-.51:h}};
const h=(x,z)=>groundHeight(w,x,z),walk=(x,z)=>walkHeight(w,x,z),p=(x,z,facing="up")=>({x:x*t,y:z*t,facing});
test("separate deck sits above the water without changing terrain or water samples",()=>{
 const points=[[12,66],[12,64],[9.5,64],[14.5,64],[12,69.5],[8,64]];
 const original=points.map(([x,z])=>[h(x,z),w.waterModel.sample(x,z),tile(Math.floor(x),Math.floor(z))]);
 const rows=[];drawFishingDock((...a)=>rows.push(a),w,h);
 assert.ok(rows.length>100);assert.ok(rows.every(a=>a.slice(2).every(Number.isFinite)));
 assert.deepEqual(points.map(([x,z])=>[h(x,z),w.waterModel.sample(x,z),tile(Math.floor(x),Math.floor(z))]),original);
 assert.ok(walk(12,64)>.42);assert.equal(h(12,64),-.51);
 assert.ok(Math.abs(walk(12,70-1e-5)-walk(12,70))<.001);
 for(let z=69;z<=70.25;z+=.05)assert.ok(slopeAt(walk,12,z).grade<.65);
});
test("dock deck is walkable but adjacent water and restricted locations are not",()=>{
 for(const [x,z] of [[9.3,64],[14.7,64],[12,63.3],[12,66],[11.3,67],[12,69.8]]){assert.ok(canOccupy(w,x*t,z*t,11));assert.equal(tileAt(w,x*t,z*t),"B");assert.equal(terrainAt(w,x*t,z*t).name,"Fishing dock");}
 for(const [x,z] of [[8.9,64],[9.1,64],[15.1,64],[10.7,66],[12,62.8]])assert.equal(canOccupy(w,x*t,z*t,11),false);
 assert.equal(canOccupy({...w,accessTile:()=>false},12*t,64*t,11),false);
 assert.equal(onFishingDock({...w,id:"shop"},12,64),false);
});
test("fishing is available at open water-facing edges but not in the middle or on the ramp",()=>{
 for(const [x,z,facing] of [[9.3,64,"left"],[14.7,64,"right"],[12,63.3,"up"],[11.3,66,"left"],[12.7,66,"right"]]){
  const q=nearbyWater(w,p(x,z,facing));assert.equal(q?.type,"Ocean");assert.equal(q.region.climate,"Moderate");assert.equal(tile(q.x,q.y),"W");assert.equal(onFishingDock(w,q.x+.5,q.y+.5),false);
 }
 assert.equal(nearbyWater(w,p(9.3,64,"right")),null);
 assert.equal(nearbyWater(w,p(14.7,64,"left")),null);
 assert.equal(nearbyWater(w,{...p(9.3,64,"right"),fishingFacingYaw:-Math.PI/2})?.type,"Ocean");
 assert.equal(nearbyWater(w,p(12,64)),null);assert.equal(nearbyWater(w,p(12,69.5)),null);
 assert.equal(fishingDockWater({...w,waterModel:{sample:()=>({edge:-.2})}},p(9.3,64)),null);
});


test("Coralie explains how to equip and select a fishing rod on each input",async()=>{
 const {fishingEquipHint}=await import("../rpg/script/willowfin-tutorial.js");
 assert.match(fishingEquipHint({mobile:{inputKind:"xbox"}}),/equip your fishing rod.*press B.*Press Y.*press RT/);
 assert.match(fishingEquipHint({mobile:{inputKind:"playstation"}}),/press Circle.*Press Triangle.*press R2/);
 assert.match(fishingEquipHint({mobile:{inputKind:"touch"}}),/tap Menu.*tap Inventory.*Tap the tool slot.*tap Interact/);
 assert.match(fishingEquipHint({controls:{keys:{inventory:"u"}}}),/press U to open Inventory/);
});
