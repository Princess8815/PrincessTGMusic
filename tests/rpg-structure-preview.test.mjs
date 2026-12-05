import test from "node:test";
import assert from "node:assert/strict";
import {assetAt,objectEditorAsset,placementCheck,applyAssetEdit} from "../rpg/script/world-assets.js";
import {rotateAsset} from "../rpg/script/asset-rotation.js";
const academy={id:"training",type:"knight-academy",name:"Willowfin Training Academy",x:20,y:20,rotation:0};
const world=()=>({id:"outside",objects:[{...academy}],buildings:[],portals:[],interiors:{},enemySpawns:[],customMines:new Map(),tiles:[],areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",visualTile:()=>"G",elevationAt:()=>0});
test("object-backed academy exposes its complete footprint from every covered tile",()=>{
 const w=world(),a=assetAt(w,20,20);assert.equal(a.kind,"object");assert.equal(a.outline,true);assert.equal(a.centeredObject,true);
 assert.deepEqual([a.x,a.y,a.w,a.h,a.modelW,a.modelH],[18,19,5,3,3.5,2.6]);
 for(let y=19;y<=21;y++)for(let x=18;x<=22;x++)assert.equal(assetAt(w,x,y).source,a.source);
 assert.equal(assetAt(w,23,20),null);
 assert.deepEqual(a.entries,[{x:20,y:22}]);
});
test("rotation swaps actual model dimensions, placement footprint and front entry",()=>{
 const a=rotateAsset(objectEditorAsset(academy));assert.deepEqual([a.w,a.h,a.modelW,a.modelH],[3,5,2.6,3.5]);
 assert.deepEqual(a.entries,[{x:17,y:21}]);
});
test("moving an object-backed building preserves its identity and center position",()=>{
 const w=world(),a=assetAt(w,20,20),b=rotateAsset(a);
 assert.equal(placementCheck(w,b,29,28),"");
 assert.ok(applyAssetEdit(w,{uid:"move",kind:"object",action:"move",id:a.id,source:a.source,x:30,y:30,rotation:1}));
 const moved=assetAt(w,30,30);assert.equal(moved.source,a.source);assert.deepEqual([moved.x,moved.y,moved.w,moved.h],[29,28,3,5]);
 assert.equal(assetAt(w,20,20),null);
});
