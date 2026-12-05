import test from "node:test";
import assert from "node:assert/strict";
import {WILLOWFIN_SHAFT_ID,WILLOWFIN_MINE_TARGET,shaftBlocked,cutShaftTriangles,drawMineShaft} from "../rpg/script/mine-shaft.js";
import {terrainData} from "../rpg/script/landscape-3d.js";
import {assetCatalogue,assetAt,placementCheck,applyAssetEdit} from "../rpg/script/world-assets.js";
import {rotateAsset} from "../rpg/script/asset-rotation.js";

const id=WILLOWFIN_MINE_TARGET;
function fixture(){
 const mine={id,mine:true,objects:[{id:"original-reward"}],portals:[{target:"mining-dungeon"}]};
 return {id:"outside",tileSize:32,tiles:[],portals:[],objects:[],buildings:[],enemySpawns:[],mineSites:[],willowfinMine:{site:{name:"Willowfin Mines"},ids:[id]},willowfinMinePortal:{target:id,label:"Enter Willowfin Mines"},interiors:{[id]:mine},returnPoints:{},areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",visualTile:()=>"G"};
}
test("ground shaft reuses the original mine and supports rotation, relocation and removal",()=>{
 const w=fixture(),mine=w.interiors[id],a=assetCatalogue(w).find(c=>c.name==="Mines").items.find(p=>p.id===WILLOWFIN_SHAFT_ID);
 assert.equal(placementCheck(w,a,10,10),"");
 const place={uid:"shaft-1",kind:"mine",action:"place",id:a.id,x:10,y:10,rotation:0};
 assert.ok(applyAssetEdit(w,place));assert.equal(w.interiors[id],mine);
 assert.deepEqual(w.returnPoints[id],{x:10,y:11});
 assert.match(placementCheck(w,a,15,15),/already placed/);
 assert.equal(applyAssetEdit(w,{...place,uid:"duplicate",x:15}),false);
 const picked=assetAt(w,10,10);assert.ok(picked.shaft);
 assert.equal(placementCheck(w,rotateAsset(picked),13,14),"");
 const move={uid:"move",kind:"portal",action:"move",source:picked.source,id,x:13,y:14,rotation:1};
 assert.ok(applyAssetEdit(w,move));assert.deepEqual(w.returnPoints[id],{x:12,y:14});
 assert.equal(shaftBlocked(w,12.5,14.5,.34),false);assert.ok(shaftBlocked(w,13.5,14.5,.34));
 const remove={uid:"remove",kind:"portal",action:"remove",source:picked.source,id,x:13,y:14};
 assert.ok(applyAssetEdit(w,remove));assert.equal(w.portals.length,0);assert.equal(w.returnPoints[id],undefined);assert.equal(w.interiors[id],mine);
 const fresh=fixture();for(const e of [place,move,remove])assert.ok(applyAssetEdit(fresh,e));assert.equal(fresh.portals.length,0);
});
test("shaft cuts only center terrain triangles and has a deep ladder chamber",()=>{
 const p={devShaft:true,x:13,y:14,devRotation:1};
 const mesh=terrainData(13,14,13,14,()=>"G",()=>0,()=>[1,1,1],4);
 assert.equal(mesh.indices.length,96);assert.equal(cutShaftTriangles(mesh,[p]).indices.length,72);
 const models=[];drawMineShaft((...args)=>models.push(args),p,()=>0);
 assert.ok(models.every(a=>a.slice(2).every(Number.isFinite)));assert.ok(models.some(a=>a[3]<-3));
});
