import test from "node:test";
import assert from "node:assert/strict";
import {pitPoints,pitLadderGeometry,pitCollision,floorHeight,minePortalAllowed,mineCut,undergroundAssetAt} from "../rpg/script/custom-mines.js";
import {cutExcavations,excavationMesh,drawExcavation} from "../rpg/script/custom-mine-render.js";
import {movePlayer} from "../rpg/script/player.js";
import {requestJump,beginFall,fallImpactDamage,GRAVITY} from "../rpg/script/player-motion.js";
import {interactClimb,tickClimb,finishShaftDrop} from "../rpg/script/ladder-motion.js";
import {walkHeight,terrainData} from "../rpg/script/landscape-3d.js";
import {assetAt,placementCheck,applyAssetEdit} from "../rpg/script/world-assets.js";

function fixture(){return {id:"outside",width:100,height:100,regions:[],tileSize:32,items:{},rockTypes:{copper:{tile:"c",name:"Copper",hardness:3,dropItem:"copper"}},rockByTile:{},treeByTile:{},treeTypes:{},tiles:[],objects:[],portals:[],interiors:{},returnPoints:{},buildings:[],enemySpawns:[],customMines:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",visualTile:()=>"G",elevationAt:()=>0};}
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

const actor=(x,z)=>({x:x*32,y:z*32,mapId:"outside",radius:7,speed:130,facing:"up",walkTime:0,stats:{health:50,stamina:10}});
test("interact latches onto the visible excavation rungs and faces the wall in all four rotations",()=>{
 for(let rotation=0;rotation<4;rotation++){
  const w=fixture();assert(applyAssetEdit(w,{...place,rotation}));
  const m=w.customMines.get("pit"),q=pitLadderGeometry(m),p=actor(q.rim.x+.5,q.rim.y+.5),g={world:w,scene:w,player:p};
  assert(interactClimb(g));assert.equal(p.x/32,q.bodyX);assert.equal(p.y/32,q.bodyZ);
  const face=({"0,-1":"down","1,0":"left","0,1":"up","-1,0":"right"})[[q.dx,q.dz].join(",")];
  assert.equal(p.facing,face);const start=p.climbY;tickClimb(g,new Set(["climb-down"]),.05);assert(p.climbY<start);
  for(let i=0;i<180&&p.climb;i++)tickClimb(g,new Set(["climb-down"]),.05);assert.equal(p.climb,null);
  assert.equal(p.x/32,q.foot.x+.5);assert.equal(p.y/32,q.foot.y+.5);assert.equal(p.stats.health,50);
  p.climbCooldown=0;assert(interactClimb(g));assert.equal(p.facing,face);
  assert.equal(p.x/32,q.bodyX);assert.equal(p.y/32,q.bodyZ);for(let i=0;i<180&&p.climb;i++)tickClimb(g,new Set(["climb-up"]),.05);assert.equal(p.climb,null);
  assert.equal(p.x/32,q.rim.x+.5);assert.equal(p.y/32,q.rim.y+.5);
 }
});
test("a deliberate jump clears the excavation lip, then gravity lands in the same pit with damage",()=>{
 const w=fixture();assert(applyAssetEdit(w,place));const p=actor(11.5,18.65),keys=new Set(["w"]);
 for(let i=0;i<8;i++)movePlayer(p,w,keys,.016);assert(p.y/32>18,"not a walking shortcut through the wall");
 assert(requestJump(p,w,walkHeight(w,p.x/32,p.y/32)));
 for(let i=0;i<180&&p.jumpActive;i++)movePlayer(p,w,i<25?keys:new Set(),.016);
 assert.equal(p.jumpActive,false);assert(p.y/32<18);assert(p.y/32>10);assert(p.landingImpact?.damage>0);assert(p.stats.health<50);
});
test("the smaller shaft falls below the collar and enters the real mine at impact",()=>{
 const w=fixture(),dest={...fixture(),id:"mine-floor",name:"Mine floor",width:30,height:30,spawn:{x:5,y:5}};
 w.interiors[dest.id]=dest;const q={x:10,y:10,devShaft:true,target:dest.id};w.portals=[q];
 const p=actor(10.5,11.24),g={world:w,get scene(){return p.mapId==="outside"?w:dest;},player:p};
 assert(requestJump(p,w,walkHeight(w,p.x/32,p.y/32)));let low=0;
 for(let i=0;i<200&&p.jumpActive;i++){movePlayer(p,w,new Set(["w"]),.016);low=Math.min(low,p.jumpHeight);}
 assert(low<-2,"the visible character should actually descend below the opening");
 assert.equal(p.shaftLanding?.portal,q);assert(p.landingImpact.damage>0);
 assert(finishShaftDrop(g,p.shaftLanding));assert.equal(p.mapId,dest.id);assert.equal(p.x,5.5*32);
});
test("fall impact scales upward, and deeper water reduces but cannot erase a heavy landing",()=>{
 const speed=h=>Math.sqrt(2*GRAVITY*h);
 assert.equal(fallImpactDamage(speed(.8)),0);
 assert(fallImpactDamage(speed(7))>fallImpactDamage(speed(3)));
 const high=speed(13),dry=fallImpactDamage(high),shallow=fallImpactDamage(high,.2),deep=fallImpactDamage(high,2);
 assert(dry>shallow&&shallow>deep&&deep>0);assert(fallImpactDamage(speed(30),2)>deep);
});
test("water cushions real player landings but still takes HP",()=>{
 const hit=(height,depth)=>{
  const w=fixture(),p=actor(12.5,12.5);
  if(depth){w.visualTile=()=>"W";w.streamGroundTile=()=>"W";w.waterModel={sample:()=>({edge:1,height:0,depth})};}
  beginFall(p,w,height);p.jumpSafe={x:10.5*32,y:12.5*32};
  for(let i=0;i<200&&p.jumpActive;i++)movePlayer(p,w,new Set(),.016);
  assert(!p.jumpActive);assert(p.landingImpact?.damage>0);
  if(depth)assert.equal(p.x,10.5*32);
  return 50-p.stats.health;
 };
 assert(hit(9,0)>hit(5,0));assert(hit(9,0)>hit(9,.55));assert(hit(9,.55)>hit(9,2));assert(hit(9,2)>0);
});
