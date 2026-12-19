import test from "node:test";import assert from "node:assert/strict";import {terrainWindow,nearSceneryAnchor,sceneState,terrainState,graphicsScale,observeFrame,terrainStreamBudget,minimapTileBounds,outdoorRenderBudget} from "../rpg/script/render-budget.js";
test("standing and camera turns reuse terrain; crossing one chunk retains most buffers",()=>{const a=terrainWindow(0,0,21),b=terrainWindow(1,0,21),c=terrainWindow(8,0,21);assert.equal(a.key,b.key);const old=new Set(a.chunks.map(x=>x.key));assert.ok(c.chunks.filter(x=>old.has(x.key)).length>=a.chunks.length*.75);assert.ok(c.chunks.some(x=>!old.has(x.key)));for(const x of [-100,-1,0,1,100]){const q=terrainWindow(x,x,21);assert.ok(q.x0<=x-21&&q.x1>=x+21&&q.z0<=x-21&&q.z1>=x+21);}});
test("static geometry updates only for relevant state; tool and facing do not rebuild the world",()=>{const w={id:"outside",tiles:["GG"],objects:[],streamTreeDamage:new Map(),farmPlots:{}},p={facing:"left",tool:{toolType:"hoe"}},a=sceneState(w,p,0,0,23);p.facing="right";p.tool={toolType:"sword"};assert.equal(sceneState(w,p,0,0,23),a);w.streamTreeDamage.set("0,0",1);assert.equal(sceneState(w,p,0,0,23),a);w.streamTreeDamage.set("0,0",0);assert.ok(sceneState(w,p,0,0,23)!==a);w.streamTreeDamage.clear();w.farmPlots["0,0"]={crop:"apple",growth:1};assert.ok(sceneState(w,p,0,0,23)!==a);assert.equal(terrainState(w,p),terrainState({...w,farmPlots:{}},p));assert.equal(nearSceneryAnchor(.5,1).join(),nearSceneryAnchor(3,2).join());});
test("adaptive resolution responds to slow frames without affecting simulation",()=>{const s={scale:1};for(let i=0;i<120;i++)observeFrame(s,i/20,"auto");assert.ok(s.scale<=.75&&s.scale>=.65);assert.equal(graphicsScale("high",2,s.scale),1.5);assert.equal(graphicsScale("low",2,s.scale),.75);assert.equal(graphicsScale("balanced",2,s.scale),1);for(let i=121;i<500;i++)observeFrame(s,6+(i-120)/60,"auto");assert.ok(s.scale>.75);});

test("very slow frames still reduce quality; returning from an inactive tab resets sampling",()=>{const s={scale:1};for(let i=0;i<=15;i++)observeFrame(s,i/3,"auto");assert.ok(s.scale<=.75);const old=s.scale;observeFrame(s,100,"auto");assert.equal(s.scale,old);assert.equal(s.frames,0);});
test("normal movement streams only a few edge chunks but a cold desktop scene loads its immediate world",()=>{
 assert.equal(terrainStreamBudget(9,true),3);
 assert.equal(terrainStreamBudget(9,true,{mobile:true}),2);
 assert.equal(terrainStreamBudget(9,false),9);
 assert.equal(terrainStreamBudget(9,false,{mobile:true}),4);
 assert.equal(terrainStreamBudget(9,false,{prewarming:true}),3);
 assert.equal(terrainStreamBudget(0,true),0);
});
test("minimap coverage includes all four rotated corners and shrinks when aligned",()=>{
 const x=13.8,y=-5.4,half=12;
 for(const angle of [0,.31,Math.PI/4,-Math.PI/3,Math.PI]){
  const [x0,y0,x1,y1]=minimapTileBounds(x,y,angle,half);
  for(const a of [-half,half])for(const b of [-half,half]){
   const i=Math.floor(x+a*Math.cos(angle)-b*Math.sin(angle)),j=Math.floor(y+a*Math.sin(angle)+b*Math.cos(angle));
   assert.ok(i>=x0&&i<=x1&&j>=y0&&j<=y1);
  }
 }
 assert.ok(minimapTileBounds(x,y,0,half)[2]-minimapTileBounds(x,y,0,half)[0]<=25);
});

test("outdoor rendering retains the local gameplay ring with fewer detail and horizon chunks",()=>{
 for(const [mobile,previous] of [[false,28],[true,24]]){
  const b=outdoorRenderBudget(mobile);
  assert.ok(b.terrain>=18&&b.terrain>11);
  assert.ok(b.horizon%8===0&&b.terrain+b.horizon>b.fogFar);
  assert.ok(b.fogNear<b.fogFar);
  let old=0,revised=0;
  for(let z=-4;z<4;z++)for(let x=-4;x<4;x++){
   const grid=terrainWindow(x,z,b.terrain);
   assert.ok(grid.x0<=x-17&&grid.x1>=x+17&&grid.z0<=z-17&&grid.z1>=z+17);
   revised+=grid.chunks.length;old+=terrainWindow(x,z,previous).chunks.length;
  }
  assert.ok(revised<old*.70,"at least 30% fewer detailed chunks");
 }
});
