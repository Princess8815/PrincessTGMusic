import test from "node:test";
import assert from "node:assert/strict";
import {areaAtGlobal,openGroveBoundary,membershipFence,clearGroveBorderTrees} from "../rpg/script/expedition.js";
import {areaAccess} from "../rpg/script/expansion-areas.js";
import {canOccupy} from "../rpg/script/world.js";
const fixture=()=>{
 const w={id:"outside",tileSize:48,tiles:Array.from({length:68},()=>"G".repeat(84)),objects:[],regions:[{id:"gilded-grove",startX:60,endX:84,startY:0,endY:22,paidRequired:true}],treeByTile:{T:{id:"regular"}},trees:new Map()};
 for(const [x,y] of [[60,13],[60,14],[61,13],[83,20]]){
  w.tiles[y]=w.tiles[y].slice(0,x)+"T"+w.tiles[y].slice(x+1);
  w.trees.set(x+","+y,{x,y,type:"regular"});
 }
 w.resourceOriginal={tiles:[...w.tiles],trees:new Map(w.trees)};
 return w;
};
test("Grove boundary has no physical wall, including on the reported crossing",()=>{
 const w=fixture();
 for(let z=0;z<22;z++)for(let x=60;x<84;x++){
  assert.equal(openGroveBoundary(x,z),true);
  assert.equal(membershipFence(x,z,{paidMembership:false},w),null);
  assert.equal(membershipFence(x,z,{paidMembership:true},w),null);
 }
 assert.equal(openGroveBoundary(59,13),false);
 assert.equal(openGroveBoundary(60,-30),false);
 assert.equal(membershipFence(60,-30,{paidMembership:true},w),null);
});
test("old perimeter trees and regeneration entries are removed while interior trees remain",()=>{
 const w=fixture();clearGroveBorderTrees(w);
 for(const [x,y] of [[60,13],[60,14],[83,20]]){
  assert.equal(w.tiles[y][x],"G");assert.equal(w.resourceOriginal.tiles[y][x],"G");
  assert.equal(w.trees.has(x+","+y),false);assert.equal(w.resourceOriginal.trees.has(x+","+y),false);
 }
 assert.equal(w.tiles[13][61],"T");assert.equal(w.trees.has("61,13"),true);
});
test("open ground remains membership restricted without a physical barrier",()=>{
 const w=fixture();clearGroveBorderTrees(w);
 let player={paidMembership:false};
 w.areaAt=(x,y)=>areaAtGlobal(x+.5,y+.5);
 w.accessTile=(x,y)=>!!w.areaAt(x,y)&&(!w.areaAt(x,y).memberOnly||player.paidMembership);
 w.visualTile=(x,y)=>membershipFence(x,y,player,w)??w.tiles[y]?.[x];
 const x=60.5*48,y=13.5*48;
 assert.equal(w.areaAt(60,13).memberOnly,true);
 assert.equal(areaAccess(w,player,x,y,10),false);
 assert.equal(canOccupy(w,x,y,10),false);
 player={paidMembership:true};
 assert.equal(areaAccess(w,player,x,y,10),true);
 assert.equal(canOccupy(w,x,y,10),true);
});

test("no generated physical barriers anywhere, including beyond Grove and on roads or shorelines",()=>{
 const w=fixture();
 for(const tile of ["G","P","B","W","^"]){
  w.tiles=Array.from({length:68},()=>tile.repeat(84));
  for(let z=-48;z<=100;z+=2)for(let x=-24;x<=108;x+=2)for(const paidMembership of [false,true]){
   assert.equal(membershipFence(x,z,{paidMembership},w),null);
  }
 }
});
