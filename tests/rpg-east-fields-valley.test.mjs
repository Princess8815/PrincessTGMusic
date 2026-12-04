import test from "node:test";
import assert from "node:assert/strict";
import {groundHeight,walkHeight,baseGroundHeight,fillEastFieldsValley,slopeAt} from "../rpg/script/landscape-3d.js";
import {treePlacementAllowed,pruneUnsafeTrees} from "../rpg/script/tree-placement.js";
// Actual sampled cross section of the east Fields seam around z=13.
const samples=[9.3,9.3,9.2,9.2,9.1,9.0,7.7,5.9,4.0,2.4,2.4,3.9,5.8,7.6,8.7,8.9,8.8,8.8];
const height=(x,z)=>samples[Math.max(0,Math.min(samples.length-1,x-53))]-.04*(z-13);
const tile=(x,z)=>x===55||x===70?"P":"G";
const w={id:"outside",visualTile:tile,streamGroundTile:tile,elevationAt:(x,z)=>height(x,z)/.44};
test("east valley fill joins the existing road shoulders and removes the steep dry trough",()=>{
 const walk=(x,z)=>walkHeight(w,x,z);
 assert.ok(walk(62.5,13.5)-baseGroundHeight(w,62.5,13.5)>5);
 for(let x=56;x<=69;x+=.1)for(let z=11;z<=21;z+=.5){
  assert.ok(slopeAt(walk,x,z).grade<.72,"steep filled ground "+x+","+z);
  assert.equal(walk(x,z),groundHeight(w,x,z));
 }
 for(const [x,z] of [[55.5,13.5],[70.5,13.5],[62.5,-1],[62.5,35.5]])assert.equal(groundHeight(w,x,z),baseGroundHeight(w,x,z));
 for(const extra of [{waterModel:{sample:()=>({edge:.2})}},{buildings:[{x:62,y:13,width:1,height:1}]},{farmTerrain:new Map([["62,13","G"]])},{combatTerrain:new Map([["62,13","G"]])},{id:"house"}])assert.equal(fillEastFieldsValley({...w,...extra},62.5,13.5,2),2);
});
test("tree root footprint rejects steep slopes, cliff lips, water and buildings",()=>{
 const g=(x,z)=>4+.15*x+.1*z;
 assert.equal(treePlacementAllowed(w,60,13,g),true);
 assert.equal(treePlacementAllowed(w,60,13,(x,z)=>4+x*1.2),false);
 assert.equal(treePlacementAllowed(w,60,13,(x,z)=>x>60.8?1:4),false);
 assert.equal(treePlacementAllowed({...w,waterModel:{sample:(x,z)=>x>60.8?{edge:.1}:null}},60,13,g),false);
 assert.equal(treePlacementAllowed({...w,buildings:[{x:61,y:13,width:2,height:2}]},60,13,g),true);
 assert.equal(treePlacementAllowed({...w,buildings:[{x:60,y:13,width:2,height:2}]},60,13,g),false);
});
test("unsafe authored trees are removed from map and resource snapshots without touching sticks or safe trees",()=>{
 const trees=new Map([["0,0",{x:0,y:0,type:"regular"}],["1,0",{x:1,y:0,type:"oak"}],["2,0",{x:2,y:0,type:"stick"}]]);
 const scene={id:"outside",tiles:["TOS"],trees,treeByTile:{T:{id:"regular"},O:{id:"oak"},S:{id:"stick"}},resourceOriginal:{tiles:["TOS"],trees:new Map(trees)}};
 assert.equal(pruneUnsafeTrees(scene,(x,z)=>x<.85?4:1),1);
 assert.equal(scene.tiles[0],"GOS");assert.equal(scene.resourceOriginal.tiles[0],"GOS");
 assert.equal(scene.trees.has("0,0"),false);assert.equal(scene.resourceOriginal.trees.has("0,0"),false);
 assert.equal(scene.trees.has("1,0"),true);assert.equal(scene.trees.has("2,0"),true);
});
