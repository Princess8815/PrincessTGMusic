import test from "node:test";
import assert from "node:assert/strict";
import {prepareWorldAssets,assetAt,assetGroundTile,assetResourceTile,assetCatalogue,placementCheck,applyAssetEdit} from "../rpg/script/world-assets.js";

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
 assert.match(placementCheck(w,b,12,5),/Entrance/);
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
test("two newly placed mines with numeric IDs have distinct interiors",()=>{
 const w=fixture(),wall={dx:1,dz:0,d:1.2};
 for(const [uid,x] of [["mine-123",10],["mine-456",20]])assert.ok(applyAssetEdit(w,{uid,kind:"mine",action:"place",id:"copper",x,y:13,wall}));
 assert.notEqual(w.mineSites[1].ids[0],w.mineSites[2].ids[0]);assert.equal(Object.keys(w.interiors).length,2);
});
