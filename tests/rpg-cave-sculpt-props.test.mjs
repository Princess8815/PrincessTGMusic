import test from "node:test";
import assert from "node:assert/strict";
import {applyAssetEdit,pathAt} from "../rpg/script/world-assets.js";
import {terrainDelta} from "../rpg/script/terrain-brush.js";
import {MINE_PROPS,MINE_RAILS,drawMineProp,drawMineRail} from "../rpg/script/mine-props.js";
import {updateNpcs,resetNpcHomes} from "../rpg/script/npcs.js";
const world=()=>({id:"outside",tileSize:32,items:{},rockTypes:{copper:{tile:"c",name:"Copper",hardness:3,dropItem:"copper"}},treeTypes:{oak:{tile:"O",name:"Oak",hardness:4,dropItem:"wood"}},monsters:{slime:{name:"Slime"}},rockByTile:{},treeByTile:{O:{id:"oak",name:"Oak"}},tiles:[],objects:[],portals:[],interiors:{},returnPoints:{},buildings:[],enemySpawns:[],customMines:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",visualTile:()=>"G",elevationAt:()=>0});
const pit={uid:"pit",kind:"mine",id:"custom-excavation",action:"place",x:10,y:10,w:6,h:6,rotation:0,source:""};
const edit=(uid,kind,id,x,y,extra={})=>({uid,kind,id,x,y,action:"place",source:"",rotation:0,mapId:"ore-mine-custom-pit-1",...extra});
test("off-grid cave carving, filling and compact undo replay without disconnected sections",()=>{
 const w=world();assert.ok(applyAssetEdit(w,pit));const f=w.interiors["ore-mine-custom-pit-1"];
 const e=[edit("carve","mine-piece","free-straight",38,36,{rotation:1}),edit("fill","mine-piece","fill",42,38),edit("undo","mine-piece","undo",37,37),edit("undo2","mine-piece","undo",37,37)];
 const expected=[":","#",":","#"];for(let i=0;i<e.length;i++){assert.ok(applyAssetEdit(w,e[i]));assert.equal(f.tiles[38][42],expected[i]);}
 assert.equal(applyAssetEdit(w,edit("isolated","mine-piece","free-room",10,10)),false);
 const fresh=world();for(const q of [pit,...e])assert.ok(applyAssetEdit(fresh,q));assert.deepEqual(fresh.interiors[f.id].tiles,f.tiles);
});
test("mine props, rails, NPC names and advanced terrain strokes persist per floor",()=>{
 const w=world(),edits=[pit,edit("room","mine-piece","free-room",38,36),edit("room2","mine-piece","free-room",43,36),edit("rail","path","rail-straight",42,38),edit("cart","object","mine-cart",42,38),edit("lamp","object","mine-lantern",43,37),edit("npc","object","npc",44,37,{name:"Ruby"}),edit("rename","object","npc",44,37,{action:"move",source:"object:npc",name:"Opal"}),...["mountain","smooth","flatten","roughen","terrace","reset-height"].map(id=>edit(id,"terrain",id,47,39,{radius:2,strength:1,level:0}))];
 for(const e of edits)assert.ok(applyAssetEdit(w,e),e.uid);
 const f=w.interiors["ore-mine-custom-pit-1"];assert.equal(pathAt(f,42,38).id,"rail-straight");assert.ok(f.objects.some(o=>o.type==="mine-cart"&&o.x===42));assert.equal(f.objects.find(o=>o.type==="npc").name,"Opal");assert.equal(terrainDelta(f,47.5,39.5),0);
 const fresh=world();for(const e of edits)assert.ok(applyAssetEdit(fresh,e));assert.deepEqual(fresh.interiors[f.id].tiles,f.tiles);
});
test("all mine prop and rail meshes have finite coordinates, including slopes",()=>{
 for(const [type] of MINE_PROPS){const calls=[];drawMineProp((...a)=>calls.push(a),{type,x:1,y:2,rotation:1},()=>0);assert.ok(calls.length&&calls.every(a=>a.slice(1).every(Number.isFinite)));}
 for(const {id} of MINE_RAILS){const calls=[];drawMineRail((...a)=>calls.push(a),{id,rotation:1},1,2,(x,z)=>.1*x+.1*z);assert.ok(calls.length&&calls.every(a=>a.slice(1).every(Number.isFinite)));}
});
test("NPCs walk authored routes without losing home coordinates",()=>{
 const n={type:"npc",x:0,y:0,wander:[{x:2,y:0}],npcWait:0},scene={tileSize:32,objects:[n]},player={x:300,y:300};
 for(let i=0;i<10;i++)updateNpcs(scene,player,.1,()=>true);
 assert.ok(n.x>0);assert.equal(n.homeX,0);assert.equal(n.homeY,0);resetNpcHomes(scene);assert.equal(n.x,0);assert.equal(n.y,0);
});
