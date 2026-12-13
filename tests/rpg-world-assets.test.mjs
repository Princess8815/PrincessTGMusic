import test from "node:test";
import assert from "node:assert/strict";
import {rotateAsset} from "../rpg/script/asset-rotation.js";
import {canOccupy,centerOf,tileAt} from "../rpg/script/world.js";
import {exteriorDoor,buildingDoorApproach,exteriorLayout} from "../rpg/script/building-access-3d.js";
import {prepareWorldAssets,assetAt,assetGroundTile,assetResourceTile,assetCatalogue,placementCheck,applyAssetEdit,pathAt} from "../rpg/script/world-assets.js";

function fixture(){
 const w={id:"outside",tileSize:32,tiles:Array.from({length:18},()=>"G".repeat(30)),
 buildings:[{id:"shop",type:"shop",x:2,y:2,width:3,height:3}],
 portals:[{target:"shop",label:"Shop",x:3,y:5},{target:"shop-back",label:"Back",x:2,y:2},{target:"ore-mine-old-1",label:"Old mine",x:1,y:12}],
 objects:[{type:"mine-entrance",id:"old-mine",x:1,y:12}],enemySpawns:[],items:{},interiors:{},
 mineSites:[{x:1,y:12,ids:["ore-mine-old-1","ore-mine-old-2"]}],
 returnPoints:{shop:{x:3,y:6},"shop-back":{x:2,y:3},"ore-mine-old-1":{x:1,y:13},"ore-mine-old-2":{x:1,y:13}},
 treeTypes:{oak:{tile:"O",name:"Oak"}},treeByTile:{O:{id:"oak",name:"Oak"}},
 rockTypes:{tin:{tile:"t"},copper:{tile:"c"},silver:{tile:"s"},gold:{tile:"g"}},rockByTile:{},
 trees:new Map(),rocks:new Map(),streamTreeDamage:new Map(),streamRockDamage:new Map(),
 areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",elevationAt:()=>0};
 w.tiles[2]="GGFFFG"+"G".repeat(24);w.tiles[8]="GGOG"+"G".repeat(26);
 w.resourceOriginal={tiles:[...w.tiles],trees:new Map([["2,8",{type:"oak"}]]),rocks:new Map()};
 w.visualTile=(x,y)=>w.tiles[y]?.[x]??"G";
 prepareWorldAssets(w);return w;
}
test("initial buildings retain their positions and front entrance priority",()=>{
 const w=fixture(),b=assetAt(w,2,2);
 assert.equal(b.source,"building:shop");assert.deepEqual(b.entries[0],{x:3,y:5});
 assert.equal(assetGroundTile(w,2,2,"F"),"G");assert.equal(w.buildings[0].x,2);
});
test("building moves preserve all linked doors, returns and terrain anchors",()=>{
 const w=fixture(),b=assetAt(w,2,2);
 assert.equal(placementCheck(w,b,12,2),"");
 assert.ok(applyAssetEdit(w,{uid:"b",kind:"building",action:"move",source:b.source,x:12,y:2}));
 assert.equal(w.portals[0].x,13);assert.equal(w.portals[1].x,12);
 assert.equal(w.returnPoints.shop.x,13);assert.equal(w.returnPoints["shop-back"].x,12);
 assert.equal(w.assetTerrainBuildings[0].x,2);assert.equal(assetAt(w,2,2),null);
});
test("placement reserves existing entrances and at least one tile between buildings",()=>{
 const w=fixture(),b=assetCatalogue(w)[0].items[0];
 w.portals.push({x:13,y:8,target:"bank"});
 assert.equal(placementCheck(w,b,12,5),"Existing entrance");
 assert.match(placementCheck(w,b,5,2),/between buildings/);
});
test("moved resource stays removed at its old coordinate when layout is replayed",()=>{
 const w=fixture(),a=assetAt(w,2,8),edit={uid:"r",kind:"tree",action:"move",source:a.source,id:"oak",x:9,y:9};
 assert.ok(applyAssetEdit(w,edit));assert.equal(assetResourceTile(w,2,8,"tree"),null);
 assert.equal(assetResourceTile(w,9,9,"tree"),"O");assert.equal(assetAt(w,2,8),null);
 const fresh=fixture();assert.ok(applyAssetEdit(fresh,edit));
 assert.equal(assetAt(fresh,2,8),null);assert.equal(assetAt(fresh,9,9).id,"oak");
});
test("moving a mine relocates its entrance, visual mouth and every floor exit",()=>{
 const w=fixture(),a=assetAt(w,1,12),wall={dx:1,dz:0,d:1.2};
 assert.ok(applyAssetEdit(w,{uid:"m",kind:"portal",action:"move",source:a.source,x:15,y:12,wall}));
 assert.equal(w.mineSites[0].x,15);assert.equal(w.objects[0].x,15);
 for(const id of w.mineSites[0].ids)assert.deepEqual(w.returnPoints[id],{x:14,y:12});
 assert.equal(assetAt(w,16,12).source,a.source);
});
test("legacy ore mine templates do not generate new mines",()=>{
 const w=fixture();assert.equal(applyAssetEdit(w,{uid:"old",kind:"mine",action:"place",id:"copper",x:10,y:13,wall:{dx:1,dz:0,d:1.2}}),false);
});

test("four quarter turns restore dimensions and all preview doors",()=>{
 const w=fixture(),a=assetAt(w,2,2);let q=a;
 for(let i=0;i<4;i++)q=rotateAsset(q);
 assert.deepEqual([q.w,q.h,q.rotation,q.entries],[a.w,a.h,a.rotation,a.entries]);
});
test("rotating a rectangular service building preserves its front, side and return coordinates",()=>{
 const w=fixture();w.buildings[0].height=2;w.portals[0].y=4;w.returnPoints.shop.y=5;w.returnPoints["shop-back"].x=2.25;
 const a=rotateAsset(assetAt(w,2,2));
 assert.equal(placementCheck(w,a,12,12),"");
 assert.ok(applyAssetEdit(w,{uid:"turn1",kind:"building",action:"move",source:a.source,x:12,y:12,rotation:1}));
 assert.deepEqual([w.buildings[0].width,w.buildings[0].height],[2,3]);
 assert.deepEqual([w.portals[0].x,w.portals[0].y],[11,13]);
 assert.equal(exteriorDoor(w,w.buildings[0]),w.portals[0]);
 assert.ok(buildingDoorApproach(w.buildings[0],11.8,13.5).allowed);
 const layout=exteriorLayout(w,w.buildings[0],(x,z)=>x*.2);assert.equal(layout.door,w.portals[0]);assert.ok(layout.supports.length>0);
 for(let r=2;r<=4;r++)assert.ok(applyAssetEdit(w,{uid:"turn"+r,kind:"building",action:"move",source:a.source,x:12,y:12,rotation:r%4}));
 assert.deepEqual([w.portals[0].x,w.portals[0].y],[13,14]);assert.deepEqual(w.returnPoints["shop-back"],{x:12.25,y:13});
});
test("all path materials can cover steep dry ground and replay independently of terrain",()=>{
 const w=fixture();w.elevationAt=(x,z)=>x*3;
 const paths=assetCatalogue(w).find(c=>c.name==="Paths").items,original=w.tiles.slice();
 assert.equal(paths.length,9);assert.deepEqual(paths.filter(p=>p.id.startsWith("rail-")).map(p=>p.id).sort(),["rail-cross","rail-curve","rail-straight"]);
 for(let i=0;i<paths.length;i++){const p=paths[i];assert.equal(placementCheck(w,p,15+i,15),"");assert.ok(applyAssetEdit(w,{uid:"p"+i,kind:"path",action:"place",id:p.id,x:15+i,y:15,rotation:i%4}));}
 const a=assetAt(w,15,15),e={uid:"pm",kind:"path",action:"move",source:a.source,id:a.id,x:15,y:16,rotation:1};
 assert.ok(applyAssetEdit(w,e));assert.equal(pathAt(w,15,15),null);assert.deepEqual(pathAt(w,15,16),{id:a.id,rotation:1});
 assert.ok(applyAssetEdit(w,{...e,uid:"pr",action:"remove",source:"15,16"}));assert.equal(pathAt(w,15,16),null);assert.deepEqual(w.tiles,original);
});
test("decorative path overlays do not turn water into a bridge or change an existing bridge",()=>{
 const w=fixture(),path=assetCatalogue(w).find(c=>c.name==="Paths").items[0];
 w.tiles[15]="G".repeat(15)+"WB"+"G".repeat(13);
 w.streamGroundTile=w.visualTile;
 for(const [x,tile,walkable] of [[15,"W",false],[16,"B",true]]){
  const y=15,p=centerOf(w,{x,y});
  assert.equal(tileAt(w,p.x,p.y),tile);
  assert.equal(canOccupy(w,p.x,p.y,4),walkable);
  assert.equal(placementCheck(w,path,x,y),"");
  assert.ok(applyAssetEdit(w,{uid:"overlay-"+tile,kind:"path",action:"place",id:path.id,x,y}));
  assert.equal(pathAt(w,x,y).id,path.id);
  assert.equal(tileAt(w,p.x,p.y),tile);
  assert.equal(canOccupy(w,p.x,p.y,4),walkable);
 }
});
