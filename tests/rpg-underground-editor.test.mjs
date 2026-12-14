import test from "node:test";
import assert from "node:assert/strict";
import {applyAssetEdit,assetCatalogue,assetAt,pathAt,placementCheck} from "../rpg/script/world-assets.js";
import {caveShellMesh} from "../rpg/script/custom-mine-render.js";
import {terrainDelta} from "../rpg/script/terrain-brush.js";
import {groundHeight} from "../rpg/script/landscape-3d.js";
const world=()=>({id:"outside",tileSize:32,items:{},rockTypes:{copper:{tile:"c",name:"Copper",hardness:3,dropItem:"copper"}},treeTypes:{oak:{tile:"O",name:"Oak",hardness:4,dropItem:"wood"}},monsters:{slime:{name:"Slime",appearance:"slime",color:"#56b976",aggressive:false,attack:1,strength:1,defense:1,maxHealth:5,maxHit:2,cooldown:2400,respawn:10000,speed:60,aggroRange:120}},rockByTile:{},treeByTile:{O:{id:"oak",name:"Oak"}},tiles:[],objects:[],portals:[],interiors:{},returnPoints:{},buildings:[],enemySpawns:[],customMines:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",visualTile:()=>"G",elevationAt:()=>0});
const pit={uid:"pit",kind:"mine",id:"custom-excavation",action:"place",x:10,y:10,w:6,h:6,rotation:0,source:""};
const edit=(uid,kind,id,x,y,extra={})=>({uid,kind,id,x,y,action:"place",source:"",rotation:0,mapId:"ore-mine-custom-pit-1",...extra});
const edits=[pit,edit("room","mine-piece","room",40,35),edit("room2","mine-piece","room",45,35),edit("path","path","brick",41,36),edit("fence","landscape","wood-fence",41,36),edit("gate","landscape","wood-gate",41,36,{memberOnly:true}),edit("sign","object","sign",42,36,{text:"Cave"}),edit("tree","tree","oak",43,36),edit("ore","rock","copper",44,36),edit("enemy","enemy","slime",44,38),edit("house","building","legacy-cottage",46,36),edit("raise","terrain","mountain",48,38,{radius:1,strength:1}),edit("water","terrain","water",42,38,{radius:1,strength:1,level:-1.2})];
test("all shared building features can be placed underground and replayed independently of the surface",()=>{
 for(const w of [world(),world()]){
  for(const e of edits)assert.ok(applyAssetEdit(w,e),e.uid);
  const f=w.interiors["ore-mine-custom-pit-1"];
  assert.equal(assetCatalogue(f).length,16);assert.ok(!assetCatalogue(f).some(c=>c.name==="Signs"));assert.ok(assetCatalogue(f).some(c=>c.name==="Dev Rooms"));
  assert.equal(pathAt(f,41,36).id,"brick");
  assert.equal(f.sharedLandscape.get("41,36").memberOnly,true);
  assert.ok(!f.objects.some(o=>o.type==="sign"));assert.notEqual(assetAt(f,42,36)?.id,"sign");
  assert.equal(f.trees.size,1);assert.equal(f.rocks.size,1);assert.equal(f.enemySpawns.length,1);assert.equal(f.buildings.length,1);
  assert.ok(terrainDelta(f,48.5,38.5)>0);assert.equal(terrainDelta(w,48.5,38.5),0);
  assert.equal(f.visualTile(42,38),"W");assert.ok(groundHeight(f,42.5,38.5)<-1.2);
  assert.ok(applyAssetEdit(w,edit("dry","terrain","dry",42,38,{radius:1,strength:1})));
  assert.equal(f.visualTile(42,38),":");
  assert.notEqual(placementCheck(f,{kind:"path",id:"brick"},10,10),"");
  assert.notEqual(placementCheck(f,{kind:"terrain",id:"mountain",radius:2,strength:1},37,37),"");
 }
});
test("cave wall segments share vertical edges at both inward and outward corners",()=>{
 const w={tiles:["#####","#:::##","#:::##","##::##","######"]},height=(x,z)=>.1*x+.04*z;
 const {walls}=caveShellMesh(w,height,0,0,5,4),edges=new Map(),key=p=>p.map(v=>Math.round(v*1e7)).join(",");
 for(let i=0;i<walls.indices.length;i+=3){
  const p=walls.indices.slice(i,i+3).map(n=>walls.positions.slice(n*3,n*3+3));
  for(let j=0;j<3;j++){const a=p[j],b=p[(j+1)%3],k=[key(a),key(b)].sort().join("|"),e=edges.get(k)??{count:0,a,b};e.count++;edges.set(k,e);}
 }
 const holes=[...edges.values()].filter(e=>e.count===1&&Math.abs(e.a[1]-height(e.a[0],e.a[2]))>.0001&&Math.abs(e.b[1]-height(e.b[0],e.b[2]))>.0001&&Math.abs(e.a[1]-e.b[1])>.35);
 assert.equal(holes.length,0);
});
