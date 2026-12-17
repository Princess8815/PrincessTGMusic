import test from "node:test";
import assert from "node:assert/strict";
import {terrainWindow} from "../rpg/script/render-budget.js";
import {ThreeWorld} from "../rpg/script/world-view-3d.js";
import {MinimapTerrain} from "../rpg/script/maps.js";
import {buildingSign} from "../rpg/script/shop-signs-3d.js";

test("a settled terrain window reuses chunk records and skips all mesh work",()=>{
 const win=terrainWindow(3,3,4);
 assert.equal(terrainWindow(2,3,4,win),win);
 assert.notEqual(terrainWindow(4,3,4,win),win);
 let builds=0,paths=0;
 const view=Object.assign(Object.create(ThreeWorld.prototype),{
  T:{Group:class{userData={};}},terrainChunks:new Map(),terrainRoot:{add(){},children:[]},
  prewarming:true,renderer:{shadowMap:{}},buildTerrainChunk(){builds++;},
  disposeTerrainGroup(){},updatePathChunk(w,x,z,root){if(root)paths++;}
 });
 const w={id:"house",tiles:[],terrainDirtyChunks:new Map()};
 for(let frame=0;frame<4;frame++)view.terrain(w,3,3,4,"interior");
 assert.equal(builds,4);
 const pending=view.terrainPending,loaded=view.terrainChunks.get("0,0"),drawn=paths;
 for(let frame=0;frame<120;frame++)view.terrain(w,3,3,4,"interior");
 assert.equal(view.terrainPending,pending);
 assert.equal(paths,drawn);
 assert.equal(builds,4);
 w.pathRevision=1;
 view.terrain(w,3,3,4,"interior");
 assert.equal(paths,drawn+4);
 w.terrainRevision=1;
 w.terrainDirtyChunks.set("0,0",1);
 view.terrain(w,3,3,4,"interior");
 assert.equal(builds,5);
 assert.notEqual(view.terrainChunks.get("0,0"),loaded);
 view.terrain(w,4,3,4,"interior");
 assert.equal(builds,7);
});

test("minimap reuses ground for camera turns and refreshes on changes",()=>{
 let painted=0, reads=0;
 const canvas={getContext:()=>({fillRect(){painted++;}})};
 const w={id:"house",tiles:[],visualTile(){reads++;return "G";}};
 const layer=new MinimapTerrain(canvas),draw=(x,time,scene=w)=>layer.draw(scene,x,4,time,18,6);
 assert.equal(draw(3,0),canvas);
 draw(3,84);draw(3,168);
 assert.equal(reads,1369);
 assert.equal(painted,1369);
 assert.equal(canvas.width,222);
 draw(3,252);
 draw(4,336);
 w.assetRevision=1;draw(4,420);
 w.pathRevision=1;draw(4,504);
 w.terrainRevision=1;draw(4,588);
 draw(4,672,{...w});
 assert.equal(reads,7*1369);
});

test("public building names stay visible but homes and cottages are unsigned",()=>{
 for(const type of ["house","farmhouse","cottage","legacy-cottage","residential"])assert.equal(buildingSign({id:"example",type,label:"Rosewood"}),null);
 assert.equal(buildingSign({id:"arcade",type:"arcade",label:"Starlight Village Arcade"}),"Starlight Village Arcade");
 assert.equal(buildingSign({id:"inn",type:"inn",label:"Silverfin Inn"}),"Silverfin Inn");
});
