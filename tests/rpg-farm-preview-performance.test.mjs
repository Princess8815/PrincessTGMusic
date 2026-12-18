import test from "node:test";
import assert from "node:assert/strict";
import {refreshFarmPreview,sceneryTileBlockers} from "../rpg/script/render-budget.js";
test("stationary farm tools no longer rescan target tiles on every frame",()=>{
 const state={},w={tileSize:48},p={x:100,y:100,facing:"down",tool:{toolType:"hoe",radius:30}};
 let checks=0;for(let frame=0;frame<600;frame++)if(refreshFarmPreview(state,w,p,frame/60))checks++;
 assert.equal(checks,75,"600 stationary frames require only 75 target checks");
 p.facing="left";assert(refreshFarmPreview(state,w,p,10));p.x+=48;assert(refreshFarmPreview(state,w,p,10));
 p.tool={toolType:"watering_can",radius:1};assert(refreshFarmPreview(state,w,p,10));
 w.assetRevision=2;assert(refreshFarmPreview(state,w,p,10));p.tool=null;assert(refreshFarmPreview(state,w,p,10));assert(!refreshFarmPreview(state,w,p,11));
 assert(refreshFarmPreview(state,{tileSize:48},p,11));
});
test("scenery blocker lookups retain fractional coordinates and collected rules",()=>{
 const w={objects:[{x:1.65,y:2.21},{x:2,y:3,collected:true}],portals:[{x:3.9,y:4.9,collected:true}]};
 assert.deepEqual([...sceneryTileBlockers(w)],["1,2","3,4"]);
});
