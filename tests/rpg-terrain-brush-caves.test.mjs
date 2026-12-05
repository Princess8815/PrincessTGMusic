import test from "node:test";
import assert from "node:assert/strict";
import {applyAssetEdit} from "../rpg/script/world-assets.js";
import {terrainDelta,editedWaterTile} from "../rpg/script/terrain-brush.js";
import {groundHeight,terrainData} from "../rpg/script/landscape-3d.js";
import {pitPolygon,pitContains,pitPoints} from "../rpg/script/custom-mines.js";
import {cutExcavations,excavationMesh,caveShellMesh,caveRoofHeight,drawCaveExit} from "../rpg/script/custom-mine-render.js";
import {moveThroughPortal} from "../rpg/script/house.js";
const world=()=>({id:"outside",tileSize:32,items:{},rockTypes:{copper:{tile:"c",name:"Copper",hardness:3,dropItem:"copper"}},rockByTile:{},treeByTile:{},treeTypes:{},tiles:[],objects:[],portals:[],interiors:{},returnPoints:{},buildings:[],enemySpawns:[],customMines:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",visualTile:()=>"G",elevationAt:()=>0,spawn:{x:2,y:2},waterModel:{sample:()=>null,ordinary:()=>null,channel:()=>null,bed:(x,z,g)=>g}});
const edit=(id,x=10,y=10)=>({uid:id+x+y,kind:"terrain",action:"place",id,x,y,radius:3,strength:2,level:0});
test("mountain brush and lower brush change continuous ground with soft falloff",()=>{
 const w=world();assert.ok(applyAssetEdit(w,edit("mountain")));assert.equal(groundHeight(w,10.5,10.5),2);
 assert.ok(terrainDelta(w,11.5,10.5)>0);assert.equal(terrainDelta(w,20,20),0);
 assert.ok(applyAssetEdit(w,edit("lower")));assert.equal(groundHeight(w,10.5,10.5),0);
});
test("water and erase modify rendered water and collision tiles",()=>{
 const w=world();assert.ok(applyAssetEdit(w,edit("water")));assert.ok(w.waterModel.sample(10.5,10.5).edge>0);
 assert.ok(w.waterModel.ordinary(10.5,10.5).edge>0);assert.equal(editedWaterTile(w,10,10,"G"),"W");
 assert.ok(groundHeight(w,10.5,10.5)<0);assert.ok(applyAssetEdit(w,edit("dry")));
 assert.ok(w.waterModel.sample(10.5,10.5).edge<0);assert.equal(editedWaterTile(w,10,10,"G"),"G");
});
test("brush replay is deterministic and protected buildings remain unchanged",()=>{
 const blocked=world();blocked.buildings.push({x:11,y:10,width:1,height:1});assert.equal(applyAssetEdit(blocked,edit("mountain")),false);
 const a=world(),b=world();for(const w of [a,b])for(const e of [edit("mountain"),edit("water",20,20),edit("dry",20,21)])assert.ok(applyAssetEdit(w,e));
 assert.deepEqual(a.terrainHeightEdits,b.terrainHeightEdits);assert.equal(a.waterModel.sample(20.5,20.5).edge,b.waterModel.sample(20.5,20.5).edge);assert.ok(a.terrainDirtyChunks.size);
});
test("irregular excavation rim matches collision and neighbor chunks",()=>{
 const m={id:"custom-excavation",uid:"m",x:8,y:8,w:6,h:7,rotation:0,bottom:-3},q=pitPoints(m);
 assert.ok(pitPolygon(m).some(([x,z])=>x!==8&&x!==14&&z!==8&&z!==15));
 assert.equal(pitContains(m,8.01,8.01),false);assert.ok(pitContains(m,11.5,11.5));assert.ok(pitContains(m,q.ladder.x+.5,q.ladder.y+.5));
 const data=terrainData(0,0,7,7,()=>"G",()=>0,()=>[1,1,1],4),cut=cutExcavations(data,[m]);assert.ok(cut.positions.some((v,i)=>v!==data.positions[i]));
 assert.ok(excavationMesh(m,()=>0,8,8,13,14).positions.every(Number.isFinite));
});
test("cave floor has continuous ceiling geometry and wall-aligned exit",()=>{
 const w=world();assert.ok(applyAssetEdit(w,{uid:"pit",kind:"mine",action:"place",id:"custom-excavation",x:10,y:10,w:5,h:5,rotation:0,name:"Cave",source:""}));
 const f=w.interiors[w.customMines.get("pit").first],p=f.portals[0];assert.ok(p.caveExit);assert.equal(f.tiles[p.y+p.caveExit.dz][p.x+p.caveExit.dx],"#");
 const m=caveShellMesh(f,()=>0,35,35,39,39);assert.ok(m.walls.indices.length&&m.ceiling.indices.length&&m.ceiling.positions.every(Number.isFinite));assert.ok(caveRoofHeight(35,35)>2.5);assert.notEqual(caveRoofHeight(35,35),caveRoofHeight(36,36));
 const models=[];drawCaveExit((...args)=>models.push(args),p,()=>0);assert.ok(models.length&&models.every(a=>a.slice(2).every(Number.isFinite)));
});
test("staff-mode traversal does not relax normal member gates",()=>{
 const w=world(),f={id:"mine",paidRequired:true,spawn:{x:37,y:37},tileSize:32};w.interiors.mine=f;
 const p={mapId:"outside",paidMembership:false,devEditing:false};assert.equal(moveThroughPortal(w,p,{target:"mine"},{developer:true}),w);
 p.devEditing=true;assert.equal(moveThroughPortal(w,p,{target:"mine"},{developer:true}),f);assert.equal(moveThroughPortal(w,p,{target:"outside",arrival:{x:10,y:10}},{developer:true}),w);assert.ok(p.devEditing);
});
