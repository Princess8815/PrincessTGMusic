import test from "node:test";
import assert from "node:assert/strict";
import {pitPoints,pitCollision,floorHeight,minePortalAllowed,mineCut,undergroundAssetAt} from "../rpg/script/custom-mines.js";
import {cutExcavations,excavationMesh,drawExcavation} from "../rpg/script/custom-mine-render.js";
import {terrainData} from "../rpg/script/landscape-3d.js";
import {assetAt,placementCheck,applyAssetEdit} from "../rpg/script/world-assets.js";

function fixture(){return {id:"outside",tileSize:32,items:{},rockTypes:{copper:{tile:"c",name:"Copper",hardness:3,dropItem:"copper"}},rockByTile:{},treeByTile:{},treeTypes:{},tiles:[],objects:[],portals:[],interiors:{},returnPoints:{},buildings:[],enemySpawns:[],customMines:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",visualTile:()=>"G",elevationAt:()=>0};}
const place={uid:"pit",kind:"mine",action:"place",id:"custom-excavation",x:10,y:10,w:6,h:8,rotation:0,name:"Copper Deep",source:""};
test("rectangular walkable excavation has a real terrain cut, independent ladder and upright entrance",()=>{
 const w=fixture();assert.equal(placementCheck(w,place,10,10),"");assert.ok(applyAssetEdit(w,place));
 const m=w.customMines.get("pit"),q=pitPoints(m);assert.deepEqual(q,{rim:{x:13,y:18},ladder:{x:13,y:17},door:{x:13,y:10},dir:[0,-1]});
 assert.equal(floorHeight(w,12.5,12.5),m.bottom);assert.equal(floorHeight(w,9.5,9.5),null);
 assert.equal(pitCollision(w,13.5,17.5,.34,13.5,16.5),false);assert.ok(pitCollision(w,13.5,18.5,.34,13.5,17.5));
 const p={x:13.5*32,y:18.5*32};assert.ok(minePortalAllowed(w,p,w.portals[0]));assert.equal(minePortalAllowed(w,p,w.portals[2]),false);
 const data=terrainData(10,10,15,17,()=>"G",()=>0,()=>[1,1,1],4);assert.equal(cutExcavations(data,[m]).indices.length,0);
 const mesh=excavationMesh(m,()=>0,10,10,15,17);assert.ok(mesh.indices.length&&mesh.positions.every(Number.isFinite));
 const models=[];drawExcavation((...args)=>models.push(args),m,()=>0);assert.ok(models.every(a=>a.slice(2).every(Number.isFinite)));
});
test("module connections, manual ores and ladder floors persist through relocation and removal",()=>{
 const w=fixture();assert.ok(applyAssetEdit(w,place));const m=w.customMines.get("pit"),f=w.interiors[m.first];
 assert.equal(f.rocks.size,0);assert.equal(f.pieces.size,1);
 const piece=(uid,id,x,y,rotation=0,source="",action="place")=>({uid,kind:"mine-piece",action,id,x,y,rotation,source,mapId:f.id});
 const edits=[piece("t1","straight",35,30),piece("t2","corner",35,25,1),piece("t3","tee",40,25,3),{uid:"ore",kind:"rock",id:"copper",action:"place",source:"",x:37,y:32,mapId:f.id},piece("lad","ladder",36,36)];
 for(const e of edits)assert.ok(applyAssetEdit(w,e),e.uid);
 assert.equal(undergroundAssetAt(f,36,32).source,"t1");assert.equal(applyAssetEdit(w,piece("isolated","room",10,10)),false);assert.equal(applyAssetEdit(w,piece("rm","straight",35,30,0,"t1","remove")),false);
 const child=w.interiors[f.portals.find(p=>p.customPiece==="ladder").target];assert.equal(child.floorNumber,2);assert.equal(child.rocks.size,0);assert.equal(child.portals[0].target,f.id);
 const move={...place,uid:"move",action:"move",source:"pit",x:20,y:20,rotation:1,w:8,h:6};assert.ok(applyAssetEdit(w,move));assert.equal(w.interiors[m.first],f);assert.equal(f.rocks.size,1);
 const fresh=fixture();for(const e of [place,...edits,move])assert.ok(applyAssetEdit(fresh,e));assert.equal(fresh.interiors[m.first].rocks.size,1);assert.equal(fresh.interiors[child.id].floorNumber,2);
 assert.ok(applyAssetEdit(w,{...place,uid:"rm",action:"remove",source:"pit"}));assert.equal(w.interiors[m.first],undefined);assert.equal(w.interiors[child.id],undefined);assert.equal(w.portals.length,0);
});
test("separate custom excavations create separate mine interiors and legacy generated mine edits do not respawn",()=>{
 const w=fixture();assert.ok(applyAssetEdit(w,place));assert.ok(applyAssetEdit(w,{...place,uid:"second",x:30,y:30}));assert.notEqual(w.customMines.get("pit").first,w.customMines.get("second").first);assert.equal(applyAssetEdit(w,{uid:"old",kind:"mine",action:"place",id:"copper",x:5,y:5}),false);
});
