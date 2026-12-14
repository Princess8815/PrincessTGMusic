import {AIR_FALLEN_SLABS,airFallenSlabAt,airGapBounds} from "../rpg/script/air-ruin-floor.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {AIR_JUMP_TILES,requestJump} from "../rpg/script/player-motion.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {AIR_CENTER,AIR_SPAWN,AIR_GAPS,AIR_FALL_LIMIT,airCanLand,airFallDepth,airGapAt,checkAirLanding,drawAirSanctuary,updateAirFocus} from "../rpg/script/air-sanctuary.js";
import {makeArcaneAltarScene,arcaneFocusNear,ARCANE_ALTAR_TYPES,drawArcaneAltarPortal} from "../rpg/script/arcane-altars.js";
import {objectFootprint} from "../rpg/script/world-object-collision.js";
import {nearestObject,canOccupy,loadWorld} from "../rpg/script/world.js";
import {assetCatalogue,applyAssetEdit} from "../rpg/script/world-assets.js";
import {stripWorldSignboards} from "../rpg/script/map-signs.js";
import {moveThroughPortal} from "../rpg/script/house.js";

const makeScene=()=>makeArcaneAltarScene({tileSize:48},"air",{x:3,y:4});
const routeBefore=[[5.5,20.5],[5.5,17.5],[12.6,17.5],[12.6,15.5],[13.42,15.5],[13.42,14.49]];
const routeAfter=[[12.86,6.50],[15.50,6.50],[15.50,4.50],[9.50,4.50]];
const jumpTargets=[[13.42,12.62],[12.86,10.48],[12.86,8.68]];
function moveToward(p,scene,x,z,hz,sprint=false){
 const t=scene.tileSize,dx=x*t-p.x,dz=z*t-p.y,d=Math.hypot(dx,dz);
 const keys=new Set(sprint?["sprint"]:[]);
 if(d>.012)keys.touchVector={x:dx/d,y:dz/d,speed:1};
 movePlayer(p,scene,keys,Math.min(1/hz,d>.012?d/p.speed:1/hz));
}
test("the true route requires exploring the corridors and then landing on two matching pieces of fallen paving",()=>{
 for(const hz of [30,60,120]){
  const scene=makeScene(),t=scene.tileSize,p=createPlayer(scene),game={scene,player:p,notify:x=>assert.fail(x)};
  p.stats.stamina=0;
  function walk(x,z){
   for(let n=0;n<hz*6&&Math.hypot(p.x-x*t,p.y-z*t)>.021;n++){
    moveToward(p,scene,x,z,hz);assert.equal(checkAirLanding(game,1/hz),false);
   }
   assert.ok(Math.hypot(p.x-x*t,p.y-z*t)<.022,"walk stalled at "+[x,z]);
  }
  function hop(x,z,slab){
   assert.ok(requestJump(p,scene,walkHeight(scene,p.x/t,p.y/t)));
   for(let n=0;n<hz&&p.jumpActive;n++){
    moveToward(p,scene,x,z,hz,true);assert.equal(checkAirLanding(game,1/hz),false);
   }
   assert.equal(p.jumpActive,false);
   assert.ok(Math.hypot(p.x-x*t,p.y-z*t)<.18,"jump missed "+[x,z]);
   if(slab)assert.equal(airFallenSlabAt(p.x/t,p.y/t),slab);
  }
  assert.equal(arcaneFocusNear(scene,p),null);
  routeBefore.forEach(([x,z])=>walk(x,z));
  jumpTargets.forEach(([x,z],i)=>hop(x,z,AIR_FALLEN_SLABS[i]));
  routeAfter.forEach(([x,z])=>walk(x,z));
  assert.equal(arcaneFocusNear(scene,p).type,"air");
  // The course is reversible: you can get back out after crafting.
  [...routeAfter].reverse().slice(1).forEach(([x,z])=>walk(x,z));
  walk(12.86,8.68);
  [1,0].forEach(i=>hop(...jumpTargets[i],AIR_FALLEN_SLABS[i]));
  hop(...routeBefore.at(-1),null);
  [...routeBefore].reverse().slice(1).forEach(([x,z])=>walk(x,z));
  assert.equal(p.stats.stamina,0);
 }
});
test("the maze has real dead ends and no walking connection between the banks",()=>{
 const scene=makeScene(),walkable=(x,z)=>scene.tiles[z]?.[x]==="."&&!airGapAt(x+.5,z+.5)&&!airFallenSlabAt(x+.5,z+.5);
 const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 const next=(x,z)=>dirs.map(([dx,dz])=>[x+dx,z+dz]).filter(([a,b])=>walkable(a,b));
 const queue=[[AIR_SPAWN.x,AIR_SPAWN.y]],visited=new Set();
 let dead=0;
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],k=x+","+z;
  if(visited.has(k))continue;
  visited.add(k);const links=next(x,z);
  if(links.length===1)dead++;
  queue.push(...links);
 }
 assert.ok(visited.size>35);assert.ok(dead>=2,"at least two discoverable dead ends");
 assert.ok(!visited.has(AIR_CENTER.x+","+AIR_CENTER.y));
 assert.ok(!airCanLand(scene,13.42,13.70,.12),"no walkable seams onto the crossing");
});
test("no bank-to-bank jump, and long jumps away from the loose slabs fail even with a speed boost",()=>{
 const gap=AIR_GAPS[0],scene=makeScene(),t=scene.tileSize;
 const edges=Array.from({length:68},(_,i)=>{const x=1.125+i*.25;return {x,...airGapBounds(gap,x)};});
 for(const a of edges)for(const b of edges){
  assert.ok(Math.hypot(a.x-b.x,a.south-b.north)>AIR_JUMP_TILES+.6,"no bank-to-bank shortcuts");
 }
 for(const x of [2.5,6.5,9.5,16.7]){
  const p=createPlayer(scene),z=airGapBounds(gap,x).south+1.05;
  p.x=x*t;p.y=z*t;p.speed=320;p.stats.stamina=100;
  assert.ok(requestJump(p,scene,walkHeight(scene,x,z)));
  for(let n=0;n<50&&p.jumpActive;n++)moveToward(p,scene,x,0,60,true);
  assert.ok(Math.hypot(p.x-x*t,p.y-z*t)<=AIR_JUMP_TILES*t+.001);
  assert.ok(p.y/t>airGapBounds(gap,x).north);
 }
});
test("the rift changes shape throughout its width while authored chipped slabs match their landing footprints",()=>{
 const g=AIR_GAPS[0],widths=[],centers=[],scene=makeScene();
 for(let x=1.5;x<18;x+=.5){const {north,south}=airGapBounds(g,x);widths.push(south-north);centers.push((north+south)/2);}
 assert.ok(Math.max(...widths)-Math.min(...widths)>.4);
 assert.ok(Math.max(...centers)-Math.min(...centers)>1);
 for(const p of AIR_FALLEN_SLABS){
  assert.equal(airFallenSlabAt(p.x,p.z),p);
  assert.equal(airCanLand(scene,p.x,p.z),true);
  assert.equal(airCanLand(scene,p.x,p.z+p.d/2+.06),true,"catch slightly clipped slab landing");
  assert.equal(airCanLand(scene,p.x,p.z+p.d/2+.31),false,"loose rubble is not a platform");
 }
});
test("a real fall drops below the floor before restarting, costs up to 2 HP, and cannot kill",()=>{
 const scene=makeScene(),p=createPlayer(scene),t=scene.tileSize,x=13.42,z=13.69;
 const g={scene,player:p,notify(msg){this.note=msg;}};
 p.x=x*t;p.y=z*t;p.stats.health=3;
 assert.equal(airCanLand(scene,x,z),false);
 for(let n=0;n<12;n++)assert.equal(checkAirLanding(g),false);
 assert.ok(airFallDepth(scene,p)>0&&airFallDepth(scene,p)<AIR_FALL_LIMIT);
 assert.equal(p.stats.health,3);
 for(let n=0;n<25&&p.y!==(AIR_SPAWN.y+.5)*t;n++)checkAirLanding(g);
 assert.equal(p.stats.health,1);assert.equal(p.y,(AIR_SPAWN.y+.5)*t);
 p.x=x*t;p.y=z*t;
 for(let n=0;n<25&&p.y!==(AIR_SPAWN.y+.5)*t;n++)checkAirLanding(g);
 assert.equal(p.stats.health,1);assert.match(g.note,/back to the start/);
});
test("the ruin and all elemental stones have distinct glowing seams",()=>{
 const scene=makeArcaneAltarScene({tileSize:48},"air",{x:7,y:8});
 const shapes=[],add=(...a)=>shapes.push(a);drawAirSanctuary(add,scene,()=>0);
 assert.ok(shapes.length>600);assert.ok(shapes.some(a=>a[0]==="grass"));
 assert.ok(!shapes.some(a=>a[0]==="glow-box"),"no in-world jump markers");
 assert.ok(shapes.some(a=>a[0]==="cylinder"&&a[5]>4));
 const n=shapes.length;const hue=new Set();
 for(const arcaneAltar of ARCANE_ALTAR_TYPES){
  const rock=[];drawArcaneAltarPortal((...a)=>rock.push(a),{x:7,y:8,arcaneRotation:1,arcaneAltar},()=>0);
  assert.equal(rock.length,15);
  assert.ok(rock.every(a=>["rock","glow-rock"].includes(a[0]))&&rock.some(a=>a[0]==="glow-rock"));assert.ok(rock.some(a=>a[6]>1.8));hue.add(rock[2][1]);shapes.push(...rock);
 }
 assert.equal(hue.size,ARCANE_ALTAR_TYPES.length);
 assert.ok(shapes.length>n);

 const groups=new Map(),pieces=[];
 const view={entity(id){if(!groups.has(id))groups.set(id,{children:[],userData:{},position:{set(...v){this.pos=v;}},rotation:{},traverse(){}});return groups.get(id);},piece(g, ...spec){pieces.push(spec);const child={rotation:{},position:{set(...v){this.pos=v;}}};g.children.push(child);return child;},height(){return 0;}};
 updateAirFocus(view,scene,0);const first=groups.get("whisperwind:focus").position.pos[1],gust=groups.get("whisperwind:gust:"+AIR_GAPS[0].start).children[0],before=gust.position.pos[0];
 updateAirFocus(view,scene,1);assert.notEqual(first,groups.get("whisperwind:focus").position.pos[1]);assert.notEqual(before,gust.position.pos[0]);
 assert.equal(pieces.filter(p=>p[0]==="ball").length,3);
 assert.equal(groups.size,AIR_GAPS.length+1);
 assert.ok([...shapes,...pieces].every(a=>a.slice(2,8).every(Number.isFinite)));
});
test("all map signs are removed without removing quest relics, service markers or waypoints",async()=>{
 const oldFetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false});
  assert.ok([w,...Object.values(w.interiors)].every(s=>!s.objects?.some(o=>o.type==="sign")));
  assert.ok(w.objects.some(o=>o.id==="vey-wind-tablet"&&o.type==="rune-relic"));
  assert.ok(w.interiors["starlight-boardwalk"].objects.some(o=>o.id==="park-bank"));
  assert.equal(assetCatalogue(w).some(c=>c.name==="Signs"),false);
  assert.equal(applyAssetEdit(w,{uid:"old-board",kind:"object",id:"sign",action:"place",x:30,y:24}),true);
  assert.ok(!w.objects.some(o=>o.id==="asset-old-board"));
  const sign={x:39,y:39,type:"sign"};
  assert.equal(objectFootprint(sign),null);assert.equal(nearestObject({objects:[sign],tileSize:48},{x:39.5*48,y:40.5*48,facing:"up"}),null);
  w.interiors["starlight-boardwalk"].objects.push(sign);
  stripWorldSignboards(w);
  assert.ok(!w.interiors["starlight-boardwalk"].objects.includes(sign));
 }finally{globalThis.fetch=oldFetch;console.warn=warn;}
});
