import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../rpg/vendor/three/three.module.min.js";
import {ThreeWorld} from "../rpg/script/world-view-3d.js";

function terrainView(mobile=false) {
 const view=Object.assign(Object.create(ThreeWorld.prototype),{
  T,mobile,renderer:{shadowMap:{}},terrainChunks:new Map(),terrainRoot:new T.Group(),
  builds:0,disposed:new Set(),pathChecks:new Map(),
  height(){return 0;},
  buildTerrainChunk(){this.builds++;},
  updatePathChunk(w,x,z,root){if(root)this.pathChecks.set(root,w.pathRevision??0);},
  disposeTerrainGroup(group){this.disposed.add(group);group.removeFromParent();}
 });
 const w={id:"outside",tiles:[],terrainDirtyChunks:new Map()};
 function settle(x,r=20){for(let i=0;i<40;i++)view.terrain(w,x,2,r,"stamp");assert.equal(view.terrainPending.length,0);}
 return {view,w,settle};
}
test("outside cold geometry is budgeted and revisits reuse detached meshes",()=>{
 const {view,w,settle}=terrainView();
 view.terrain(w,2,2,20,"stamp");
 assert.equal(view.builds,8);
 settle(2);
 const first=view.terrainChunks.get("-3,0"),horizon=view.horizonGroup;
 settle(10);
 assert.equal(view.parkedTerrain.get("-3,0"),first);
 assert.equal(first.parent,null);
 assert.equal(horizon.parent,null);
 assert.equal(view.disposed.has(first),false);
 const before=view.builds;
 w.pathRevision=1;
 settle(2);
 assert.equal(view.builds,before);
 assert.equal(view.terrainChunks.get("-3,0"),first);
 assert.equal(view.pathChecks.get(first),1);
 assert.equal(view.horizonGroup,horizon);
});
test("dirty parked geometry is rebuilt and both hide caches have hard caps",()=>{
 const {view,w,settle}=terrainView(true);
 settle(2);const first=view.terrainChunks.get("-3,0");
 settle(10);
 w.terrainRevision=1;w.terrainDirtyChunks.set("-3,0",1);
 settle(2);
 assert.equal(view.disposed.has(first),true);
 assert.notEqual(view.terrainChunks.get("-3,0"),first);
 assert.equal(view.terrainChunks.get("-3,0").userData.brushRevision,1);
 for(let x=10;x<=90;x+=8)settle(x);
 assert.ok(view.parkedTerrain.size<=12);
 assert.ok(view.parkedHorizons.size<=1);
 const cached=[...view.parkedTerrain.values(),...view.parkedHorizons.values()];
 view.terrain(w,90,2,20,"changed");
 for(const group of cached)assert.equal(view.disposed.has(group),true);
});
test("an unchanged outdoor scenery window reuses its actual scene roots; revisions invalidate it",()=>{
 const view=Object.assign(Object.create(ThreeWorld.prototype),{T,scene:new T.Scene(),renderer:{shadowMap:{}},builds:0,buildTiles(w,p,time,mode){this.builds++;this.lastWorld=w;this.lastMode=mode;}});
 Object.assign(view,view.freshCache());view.scene.add(...view.sceneryRoots(view));
 const w={id:"outside"};
 const draw=(x,state="same",rev="1")=>view.updateScenery(w,{},0,"first",null,[x,2],state,rev);
 draw(2);const first=view.staticRoot;draw(6);
 assert.equal(first.parent,null);
 draw(2);assert.equal(view.staticRoot,first);assert.equal(view.builds,2);
 draw(6,"road edit","2");
 assert.equal(view.builds,3);
 draw(2,"road edit","2");
 assert.equal(view.builds,4);
 assert.notEqual(view.staticRoot,first);
});
