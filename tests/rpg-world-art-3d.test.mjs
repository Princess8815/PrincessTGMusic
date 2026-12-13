import test from "node:test";
import assert from "node:assert/strict";
import {treeModel,visualNoise,gearPalette,equippedVisuals,armorModel,sceneryModel} from "../rpg/script/world-art-3d.js";
import {reachableResource,interactionScore} from "../rpg/script/interaction-reach.js";
test("tree species and coordinate variation produce distinct stable geometry",()=>{const build=(kind,x)=>{const rows=[];treeModel((...a)=>rows.push(a),kind,x,0,8);return rows;};assert.deepEqual(build("oak",2),build("oak",2));assert.notDeepEqual(build("oak",2),build("oak",3));assert.notDeepEqual(build("regular",2),build("oak",2));assert.ok(build("willow",2).some(a=>a[0]==="tree-crown"&&a[6]>.75&&a[5]<.5));assert.ok(build("pine",2).some(a=>a[0]==="cone"));});
test("armor follows equipped slots and material tiers",()=>{const ids={head:"bronze_helmet",chest:"iron_chestplate",gloves:"steel_gloves",offhand:"steel_shield"};const gear=equippedVisuals({get:s=>ids[s]?{id:ids[s]}:null,item:s=>ids[s]?{name:ids[s]}:null});assert.deepEqual(Object.keys(gear),["head","chest","gloves","offhand"]);assert.notDeepEqual(gearPalette(ids.head),gearPalette(ids.chest));assert.notDeepEqual(gearPalette("leather_helmet"),gearPalette("axolotlite_helmet"));assert.notDeepEqual(gearPalette("adamantite_helmet"),gearPalette("runite_helmet"));const rows=[];armorModel((...a)=>rows.push(a),gear);assert.ok(rows.length>10);const first=[];armorModel((...a)=>first.push(a),gear,true);assert.equal(first.length,2);const empty=[];armorModel((...a)=>empty.push(a),{});assert.equal(empty.length,0);});
test("scenery has distinct meshes without gameplay data",()=>{for(const kind of ["bush","flowers","mushrooms","pebbles","barrel","crate","bench","lamp","well","logs","pillar"]){const rows=[];sceneryModel((...a)=>rows.push(a),kind,3,0,4);assert.ok(rows.length>0,kind);assert.ok(rows.every(a=>a.slice(2,8).every(Number.isFinite)),kind);}});
test("extended resource interaction only reaches a nearby forward tile",()=>{const p={x:19,y:24,radius:11,facing:"right"},w={tileSize:48,tiles:["GGG"]},lookup=(x,y)=>x===1?{x,y}:null;assert.deepEqual(reachableResource(w,p,lookup),{x:1,y:0});assert.equal(reachableResource({...w,tiles:["#GG"]},p,lookup),null);assert.equal(reachableResource(w,{...p,facing:"left"},lookup),null);assert.ok(Number.isFinite(interactionScore(p,p.x+70,p.y)));assert.equal(interactionScore(p,p.x-70,p.y),Infinity);assert.equal(interactionScore(p,p.x+75,p.y),Infinity);});

test("armored boots use rounded soles and fitted toe caps rather than boxes",()=>{const rows=[];armorModel((...a)=>rows.push(a),{boots:{id:"steel_boots"}});assert.equal(rows.length,14);assert.ok(rows.every(r=>r[0]==="ball"));assert.ok(rows.filter(r=>r[3]<.04&&r[6]<.05).length===2);assert.ok(rows.every(r=>/Knee$/.test(r[10])));});

test("oak has a broad crown, birch reaches higher, and tree batches stay bounded",()=>{
 const model=kind=>{const rows=[];treeModel((...a)=>rows.push(a),kind,2,0,8);return rows;};
 const extents=kind=>{
  const leaves=model(kind).filter(r=>r[0]==="tree-crown");
  return {width:Math.max(...leaves.map(r=>r[2]+r[5]/2))-Math.min(...leaves.map(r=>r[2]-r[5]/2)),top:Math.max(...leaves.map(r=>r[3]+r[6]/2))};
 };
 assert.ok(extents("oak").width>extents("birch").width*1.3);
 assert.ok(extents("birch").top>extents("oak").top);
 for(const kind of ["regular","oak","dark_oak","willow","pine","birch","maple","blood","magic","axolotl","crystal","golden","dead","stump","stick"]){
  const rows=model(kind);
  assert.ok(rows.length>0&&rows.length<=30,kind);
  assert.ok(rows.every(r=>r.slice(2).every(Number.isFinite)),kind);
 }
});
