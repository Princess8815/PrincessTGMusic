import test from "node:test";
import assert from "node:assert/strict";
import {applyTerrainBrush,editedGrassTile,terrainCatalogue,terrainDelta} from "../rpg/script/terrain-brush.js";
const fixture=()=>({id:"outside",areaAt:()=>({x:40,y:40}),streamGroundTile:(x,y)=>x===11&&y===10?"W":"D",buildings:[{x:9,y:10,width:1,height:1}],portals:[],farmTerrain:new Map([["10,9","D"]]),assetPaths:new Map([["10,10",{id:"dirt"}],["10,11",{id:"rail-straight"}]]),terrainHeightEdits:new Map([["10,10",2]]),treeByTile:{O:{}},rockByTile:{R:{}}});
const e={uid:"grass",kind:"terrain",id:"grass",action:"place",x:10,y:10,radius:2,strength:1};
test("grass covers dirt and paths but protects structures, farm, water, rails and resources",()=>{
 const w=fixture();assert.ok(terrainCatalogue().items.some(a=>a.id==="grass"));assert.ok(applyTerrainBrush(w,e));
 assert.equal(editedGrassTile(w,10,10,"D"),"G");assert.equal(w.assetPaths.has("10,10"),false);
 for(const [x,y] of [[9,10],[10,9],[11,10],[10,11]])assert.equal(w.terrainGrassEdits.has(x+","+y),false);
 assert.ok(w.assetPaths.has("10,11"));assert.equal(editedGrassTile(w,10,10,"O"),"O");assert.equal(editedGrassTile(w,10,10,"R"),"R");assert.equal(terrainDelta(w,10.5,10.5),2);
 assert.ok(w.terrainDirtyChunks.size);assert.equal(applyTerrainBrush(w,e),false);
 const fresh=fixture();assert.ok(applyTerrainBrush(fresh,e));assert.deepEqual([...fresh.terrainGrassEdits],[...w.terrainGrassEdits]);
});

test("staff grass brush paints estate paths without touching personal crops, house, pond or access",()=>{const w={id:"outside",areaAt:()=>({x:49,y:51}),streamGroundTile:()=> "P",farmTerrain:new Map([["10,10","P"],["11,10","W"],["10,9","F"]]),farmPlots:{"9,10":{crop:"turnip"}},buildings:[{x:10,y:9,width:1,height:1}],portals:[{x:10.5,y:11}],assetPaths:new Map([["10,10",{id:"dirt"}]])};assert.ok(applyTerrainBrush(w,e));assert.equal(editedGrassTile(w,10,10,"P"),"G");for(const k of ["11,10","10,9","9,10","10,11"])assert.equal(w.terrainGrassEdits.has(k),false);assert.equal(w.farmPlots["9,10"].crop,"turnip");assert.equal(w.assetPaths.has("10,10"),false);});
