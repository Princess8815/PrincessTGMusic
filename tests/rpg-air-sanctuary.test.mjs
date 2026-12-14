import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {AIR_CENTER,AIR_PATH,AIR_SPAWN,drawAirSanctuary,updateAirFocus} from "../rpg/script/air-sanctuary.js";
import {makeArcaneAltarScene,arcaneFocusNear,ARCANE_ALTAR_TYPES,drawArcaneAltarPortal} from "../rpg/script/arcane-altars.js";
import {objectFootprint} from "../rpg/script/world-object-collision.js";
import {nearestObject,canOccupy,loadWorld} from "../rpg/script/world.js";
import {assetCatalogue,applyAssetEdit} from "../rpg/script/world-assets.js";
import {stripWorldSignboards} from "../rpg/script/map-signs.js";
import {moveThroughPortal} from "../rpg/script/house.js";

test("Whisperwind's gold path is walkable through the windbreaks and reaches the true crafting focus",()=>{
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
test("the ruin and all elemental stones have distinct glowing seams",()=>{
 const scene=makeArcaneAltarScene({tileSize:48},"air",{x:7,y:8});
 const shapes=[],add=(...a)=>shapes.push(a);drawAirSanctuary(add,scene,()=>0);
 assert.ok(shapes.length>600);assert.ok(shapes.some(a=>a[0]==="grass"));
 assert.ok(shapes.some(a=>a[0]==="cylinder"&&a[5]>4));
 const n=shapes.length;const hue=new Set();
 for(const arcaneAltar of ARCANE_ALTAR_TYPES){
  const rock=[];drawArcaneAltarPortal((...a)=>rock.push(a),{x:7,y:8,arcaneRotation:1,arcaneAltar},()=>0);
  assert.equal(rock.length,15);
  assert.ok(rock.every(a=>["rock","glow-rock"].includes(a[0]))&&rock.some(a=>a[0]==="glow-rock"));assert.ok(rock.some(a=>a[6]>1.8));hue.add(rock[2][1]);shapes.push(...rock);
 }
 assert.equal(hue.size,ARCANE_ALTAR_TYPES.length);
 assert.ok(shapes.length>n);

 const group={children:[],userData:{},position:{set(...v){this.pos=v;}},rotation:{},traverse(){}};
 const pieces=[];
 const view={entity(){return group;},piece(g, ...spec){pieces.push(spec);g.children.push({position:{set(){}}});},height(){return 0;}};
 updateAirFocus(view,scene,0);const first=group.position.pos[1];
 updateAirFocus(view,scene,1);assert.notEqual(first,group.position.pos[1]);
 assert.equal(pieces.filter(p=>p[0]==="ball").length,3);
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
