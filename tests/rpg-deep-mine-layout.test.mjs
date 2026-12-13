import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildDeepFloor} from "../rpg/script/deep-mine.js";
import {deepMineLayout,deepWaterfallGeometry} from "../rpg/script/deep-mine-layout.js";
import {createWaterField} from "../rpg/script/water-system-3d.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {requestJump} from "../rpg/script/player-motion.js";
const read=name=>JSON.parse(readFileSync(new URL("../rpg/json/"+name+".json",import.meta.url),"utf8"));
const setup=()=>({tileSize:48,rockTypes:read("rock-types"),items:read("items"),monsters:read("monsters")});
const key=(x,y)=>x+","+y,directions=[[1,0],[-1,0],[0,1],[0,-1]];
function reachable(s,start){
 const walk=(x,y)=>s.tiles[y]?.[x]===":"&&!s.deepVoid.has(key(x,y))&&!s.objects.some(o=>["deep-supply-barrel","deep-wood"].includes(o.type)&&o.x===x&&o.y===y);
 const found=new Set([key(start.x,start.y)]),queue=[start];
 for(let i=0;i<queue.length;i++)for(const [dx,dy] of directions){
  const x=queue[i].x+dx,y=queue[i].y+dy,a=key(x,y);
  if(walk(x,y)&&!found.has(a)){found.add(a);queue.push({x,y});}
 }
 return found;
}
function waterField(s){
 return createWaterField({tile:(x,y)=>s.tiles[y]?.[x],centerHeight:()=>0,outdoor:false});
}
test("all 100 floors keep the main route, preserve stair anchors and use varied layouts",()=>{
 const shapes=new Set(),themes=new Set(),variants=new Set(),rivers=[],w=setup();
 for(let floor=1;floor<=100;floor++){
  const s=buildDeepFloor(w,floor,20261213+floor,undefined,true);
  const {shape,theme,course,river}=s.deepLayout;
  shapes.add(shape);themes.add(theme.id);
  const seen=reachable(s,s.spawn);
  const gate=s.portals.find(p=>p.deepGate);
  assert.ok(seen.has(key(gate.x,gate.y)),`floor ${floor} needs a dry route from spawn to puzzle`);
  for(const obj of s.objects.filter(o=>o.deepContent&&!o.parkour))assert.ok(directions.some(([dx,dy])=>seen.has(key(obj.x+dx,obj.y+dy))),`floor ${floor} ${obj.type} must be reachable`);
  assert.equal(s.tiles[2][12],":");
  if(s.deepArena){
   for(let y=s.deepArena.y0;y<s.deepGateY;y++)for(let x=11;x<=13;x++)assert.equal(s.tiles[y][x],":");
   assert.equal(s.tiles[s.deepArena.centerY][s.deepArena.centerX],":");
  }
  if(course){
   variants.add(course.kind);
   assert.ok(seen.has(key(course.launch.x,course.launch.y)));
   const chest=s.objects.find(o=>o.parkour);
   assert.deepEqual({x:chest.x,y:chest.y},course.chest);
   for(const p of course.platforms)assert.equal(seen.has(key(p.x,p.y)),false,"parkour islands cannot be reached by walking");
   for(const p of course.hazards){
    if(course.hazard==="water")assert.equal(s.tiles[p.y][p.x],"W");
    else assert.ok(s.deepVoid.has(key(p.x,p.y)));
   }
  }
  if(river){
   rivers.push(floor);
   for(const p of river.cells)assert.equal(s.tiles[p.y][p.x],"W");
   if(river.fall){
    const data=deepWaterfallGeometry(river.fall,waterField(s),0,0,s.width-1,s.height-1);
    assert.ok(data.indices.length>0&&data.positions.every(Number.isFinite));
    assert.equal(data.flow.length,data.positions.length/3*4);
    assert.equal(deepWaterfallGeometry(river.fall,waterField(s),s.width,s.height,s.width+9,s.height+9).indices.length,0);
   }
  }
 }
 assert.equal(shapes.size,6);assert.equal(themes.size,6);assert.equal(variants.size,3);
 assert.ok(rivers.length>=12&&rivers.length<=30);
});
test("parkour variants use the real player jump without stamina, and can return",()=>{
 const seen=new Set(),w=setup();
 for(let floor=3;floor<=100&&seen.size<3;floor+=3){
  const s=buildDeepFloor(w,floor,20261213+floor,"pipes",true),c=s.deepLayout.course;
  if(!c||seen.has(c.kind))continue;
  seen.add(c.kind);s.waterModel=waterField(s);
  const p=createPlayer({...s,spawn:c.launch});p.stats.stamina=0;
  const t=s.tileSize,route=[c.launch,...c.platforms];
  const hop=(a,b)=>{
   assert.equal(Math.abs(a.x-b.x)+Math.abs(a.y-b.y),2);
   const controls=new Set([b.x>a.x?"d":b.x<a.x?"a":b.y>a.y?"s":"w"]),tx=(b.x+.5)*t,ty=(b.y+.5)*t;
   assert.equal(requestJump(p,s,walkHeight(s,p.x/t,p.y/t)),true);
   for(let i=0;i<100&&p.jumpActive;i++)movePlayer(p,s,Math.hypot(p.x-tx,p.y-ty)>2?controls:new Set(),.01);
   assert.ok(!p.jumpActive&&!p.waterLanding&&Math.hypot(p.x-tx,p.y-ty)<4,`cannot land on ${c.kind} at ${b.x},${b.y}`);
   assert.equal(p.stats.stamina,0);
  };
  for(let i=1;i<route.length;i++)hop(route[i-1],route[i]);
  for(let i=route.length-1;i>0;i--)hop(route[i],route[i-1]);
 }
 assert.equal(seen.size,3);
});
test("layout plan is seed-reproducible and each terrain feature avoids early puzzle fixtures",()=>{
 for(let floor=1;floor<=100;floor++)for(const seed of [0,1,4294967295]){
  const a=deepMineLayout(floor,seed,29,35),b=deepMineLayout(floor,seed,29,35);
  assert.deepEqual(a,b);
  for(const p of [...(a.river?.cells??[]),...(a.course?.hazards??[])])assert.ok(p.y>18&&p.x!==12);
 }
});
