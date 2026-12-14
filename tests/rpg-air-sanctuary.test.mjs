import {airFallenSlabAt,airGapBounds} from "../rpg/script/air-ruin-floor.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {requestJump} from "../rpg/script/player-motion.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {AIR_CENTER,AIR_PATH,AIR_SPAWN,AIR_GAPS,AIR_FALL_LIMIT,airCanLand,airFallDepth,airGapAt,checkAirLanding,drawAirSanctuary,updateAirFocus} from "../rpg/script/air-sanctuary.js";
import {makeArcaneAltarScene,arcaneFocusNear,ARCANE_ALTAR_TYPES,drawArcaneAltarPortal} from "../rpg/script/arcane-altars.js";
import {objectFootprint} from "../rpg/script/world-object-collision.js";
import {nearestObject,canOccupy,loadWorld} from "../rpg/script/world.js";
import {assetCatalogue,applyAssetEdit} from "../rpg/script/world-assets.js";
import {stripWorldSignboards} from "../rpg/script/map-signs.js";
import {moveThroughPortal} from "../rpg/script/house.js";

test("Whisperwind's terrace route reaches the true crafting focus",()=>{
 const root={id:"outside",tileSize:48,interiors:{},items:{}},s=makeArcaneAltarScene(root,"air",{x:5,y:6});
 root.interiors[s.id]=s;
 assert.equal(s.airSanctuary,true);assert.equal(s.objects.length,0);
 assert.deepEqual(AIR_PATH[0],[AIR_SPAWN.x,AIR_SPAWN.y]);assert.deepEqual(AIR_PATH.at(-1),[AIR_CENTER.x,AIR_CENTER.y]);
 for(let i=1;i<AIR_PATH.length;i++){
  const [x,z]=AIR_PATH[i-1],[a,b]=AIR_PATH[i];
  for(let k=0;k<=40;k++){
   const u=x+.5+(a-x)*k/40,v=z+.5+(b-z)*k/40;
   assert.ok(canOccupy(s,u*48,v*48,11),"Path blocked at "+u+","+v);
  }
 }
 const p={radius:11};moveThroughPortal(root,p,{target:s.id,arcaneAltar:"air"},{inventory:{count:id=>Number(id==="rune_locator_air")}});
 assert.equal(arcaneFocusNear(s,p),null);
 Object.assign(p,{x:(AIR_CENTER.x+.5)*48,y:(AIR_CENTER.y+.5)*48});
 assert.equal(arcaneFocusNear(s,p).type,"air");
 assert.equal(moveThroughPortal(root,p,s.portals[0]),root);
});
test("all three wind gaps require a jump and work in either direction without stamina",()=>{
 const scene=makeArcaneAltarScene({tileSize:48},"air",{x:3,y:4}),t=scene.tileSize;
 for(const gap of AIR_GAPS){
  for(const hz of [30,60,120])for(const north of [true,false]){
   const x=gap.x+.5,z=north?gap.end+.24:gap.start-.24,p=createPlayer(scene);
   p.x=x*t;p.y=z*t;p.stats.stamina=0;
   assert.ok(airGapAt(x,gap.start+.14));
   assert.ok(requestJump(p,scene,walkHeight(scene,x,z)));
   const g={scene,player:p,notify:()=>assert.fail("jump failed at "+z+" @"+hz)};
   const keys=new Set([north?"w":"s"]);
   for(let i=0;i<hz&&p.jumpActive;i++){
    movePlayer(p,scene,keys,1/hz);
    assert.equal(checkAirLanding(g),false);
   }
   assert.equal(p.jumpActive,false);
   assert.ok(north?p.y/t<gap.start:p.y/t>=gap.end,"jump did not clear the gap");
   assert.equal(p.stats.stamina,0);
  }
 }
});
test("the three tears bend and vary in width, and the wedged slab can be used for a two-jump crossing",()=>{
 for(const gap of AIR_GAPS){
  const widths=[],centers=[];
  for(let x=1.5;x<18;x+=.5){
   const {north,south}=airGapBounds(gap,x);
   assert.ok(south>north);
   widths.push(south-north);centers.push((north+south)/2);
  }
  assert.ok(Math.max(...widths)-Math.min(...widths)>.4);
  assert.ok(Math.max(...centers)-Math.min(...centers)>1.0);
 }
 const gap=AIR_GAPS.at(-1),scene=makeArcaneAltarScene({tileSize:48},"air",{x:3,y:4}),p=createPlayer(scene),t=scene.tileSize;
 const game={scene,player:p,notify:msg=>assert.fail(msg)};
 p.x=8.5*t;p.y=(gap.end+.21)*t;p.stats.stamina=0;
 for(let hop=0;hop<2;hop++){
  assert.ok(requestJump(p,scene,walkHeight(scene,p.x/t,p.y/t)));
  for(let f=0;f<60&&p.jumpActive;f++){
   const keys=hop===0&&p.y/t<=10.14?new Set():new Set(["w"]);
   movePlayer(p,scene,keys,1/60);
   assert.equal(checkAirLanding(game),false);
  }
  if(hop===0)assert.ok(airFallenSlabAt(p.x/t,p.y/t),"landed on the loose slab");
 }
 assert.ok(p.y/t<gap.start);
});
test("walking off or landing short restarts the trial, hurts, and cannot kill",()=>{
 const scene=makeArcaneAltarScene({tileSize:48},"air",{x:3,y:4}),p=createPlayer(scene),t=scene.tileSize;
 const g={scene,player:p,notify(msg){this.note=msg;},audio:{playEffect(){}}};
 const gap=AIR_GAPS[0],x=(gap.x+.5)*t,z=(gap.end+.20)*t;
 p.x=x;p.y=z;p.stats.health=3;
 for(let i=0;i<55&&p.y<(AIR_SPAWN.y+.5)*t;i++){
  movePlayer(p,scene,airFallDepth(scene,p)>.15?new Set():new Set(["w"]),1/60);
  checkAirLanding(g);
 }
 assert.equal(p.stats.health,1);assert.equal(p.y,(AIR_SPAWN.y+.5)*t);
 p.x=x;p.y=(gap.end-.34)*t;p.jumpActive=true;assert.equal(checkAirLanding(g),false);
 p.jumpActive=false;assert.equal(checkAirLanding(g),false);
 for(let i=0;i<30&&p.y!==(AIR_SPAWN.y+.5)*t;i++)checkAirLanding(g);
 assert.equal(p.stats.health,1);assert.match(g.note,/back to the start/);
 assert.equal(p.x,(AIR_SPAWN.x+.5)*t);assert.equal(p.y,(AIR_SPAWN.y+.5)*t);
});
test("jagged lips and clipped slab landings catch your feet; reset waits until you are below the floor",()=>{
 const scene=makeArcaneAltarScene({tileSize:48},"air",{x:3,y:4}),p=createPlayer(scene),t=scene.tileSize;
 const g={scene,player:p,notify(){}};
 const x=8.5,edge=airGapBounds(AIR_GAPS.at(-1),x);
 assert.equal(airGapAt(x,edge.south-.10),true);
 assert.equal(airCanLand(scene,x,edge.south-.10),true);
 assert.equal(airCanLand(scene,8.5,10.34),true);
 // Slightly past the visibly chipped end of the wedged slab.
 assert.equal(airGapAt(8.50,10.36),true);
 assert.equal(airCanLand(scene,8.50,10.36),true);
 p.x=x*t;p.y=(edge.south-.10)*t;
 for(let i=0;i<30;i++)assert.equal(checkAirLanding(g),false);
 assert.equal(p.y,(edge.south-.10)*t);
 assert.equal(airFallDepth(scene,p),0);
 p.y=(edge.south-.37)*t;
 assert.equal(airCanLand(scene,x,p.y/t),false);
 const hp=p.stats.health;
 for(let i=0;i<12;i++)assert.equal(checkAirLanding(g),false);
 assert.ok(airFallDepth(scene,p)>0&&airFallDepth(scene,p)<AIR_FALL_LIMIT);
 assert.equal(p.stats.health,hp);
 for(let i=0;i<20&&p.y!==(AIR_SPAWN.y+.5)*t;i++)checkAirLanding(g);
 assert.equal(p.y,(AIR_SPAWN.y+.5)*t);
 assert.equal(p.stats.health,hp-2);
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
 updateAirFocus(view,scene,0);const first=groups.get("whisperwind:focus").position.pos[1],gust=groups.get("whisperwind:gust:18").children[0],before=gust.position.pos[0];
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
