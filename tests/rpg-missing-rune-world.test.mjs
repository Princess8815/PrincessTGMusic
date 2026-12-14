import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld,canOccupy,regionAt} from "../rpg/script/world.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {moveThroughPortal,planDoorPassage,portalNear,walkedTravelDoor} from "../rpg/script/house.js";
import {boundaryDoor,enclosedBuilding} from "../rpg/script/interior-shell-3d.js";
import {LIBRARY,LIBRARY_ENTRY,LIBRARIAN,RUNE_RELICS,RUNE_RUINS_NAME,drawRuneRuin} from "../rpg/script/missing-rune-world.js";

test("the ruined quest sites and library can be reached on foot and library returns safely",async()=>{
 const fetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),t=w.tileSize;
  assert.ok(w.recipes.quest_focus_spindle);assert.ok(!w.recipes.quest_vey_enchanted_staff);
  const player={mapId:"outside",x:32.5*t,y:33.5*t,radius:11,paidMembership:false};
  prepareWorldAssets(w);new ExpeditionWindow(w).attach(player,{deferLadders:true});
  const reachable=(s,start,minX,maxX,minZ,maxZ)=>{
   const queue=[start],seen=new Set();
   for(const [x,z] of queue)for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const a=x+dx,b=z+dz,key=a+","+b;
    if(a<minX||a>maxX||b<minZ||b>maxZ||seen.has(key)||!canOccupy(s,(a+.5)*t,(b+.5)*t,11))continue;
    seen.add(key);queue.push([a,b]);
   }
   return seen;
  };
  const outside=reachable(w,[32,33],20,42,17,35);
  for(const relic of RUNE_RELICS){
   const o=w.objects.find(x=>x.id===relic.id);
   assert.deepEqual([o.x,o.y],[relic.x,relic.y]);
   assert.match(w.visualTile(o.x,o.y),/^[GL]$/);
   assert.equal(regionAt(w,(o.y+.5)*t,(o.x+.5)*t),RUNE_RUINS_NAME);
   assert.ok(o.y<w.regions.find(region=>region.id==="village").startY);

   assert.ok([[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dz])=>outside.has((o.x+dx)+","+(o.y+dz))),o.id);
  }
  const court=reachable(w,[25,20],21,27,17,21);
  assert.ok(court.has("23,19")&&court.has("26,19"),"both chambers open into the same walkable courtyard");
  for(const wall of w.runeRuinWalls)assert.equal(canOccupy(w,wall.x*t,wall.y*t,11),false,"visible masonry must block walking");
  const stone=[];
  drawRuneRuin((...part)=>stone.push(part),RUNE_RELICS[0],()=>0);
  assert.ok(stone.filter(p=>p[0]==="box"&&p[3]>.75).length>=10,"multiple standing masonry courses should render");
  assert.ok(stone.some(p=>p[2]<23)&&stone.some(p=>p[2]>27),"a single ruin model spans both wings");
  assert.ok(outside.has(LIBRARY_ENTRY.x+","+LIBRARY_ENTRY.y));
  const p=w.portals.find(o=>o.target===LIBRARY);
  Object.assign(player,{x:(p.x+.5)*t,y:(p.y+.55)*t,facing:"up"});
  assert.equal(portalNear(w,player),p);p.open=true;
  assert.equal(walkedTravelDoor(w,player,player.x,player.y,w,new Set(["w"])),p);
  const incoming=planDoorPassage(w,w,p,player,canOccupy);
  assert.ok(incoming&&!incoming.blocked);
  assert.ok(enclosedBuilding(incoming.dest));
  assert.equal(boundaryDoor(incoming.dest,incoming.back)?.side,2);
  const s=moveThroughPortal(w,player,p);
  assert.equal(s.id,LIBRARY);
  assert.equal(s.objects.find(o=>o.id===LIBRARIAN).name,"Librarian Elowen");
  const inside=reachable(s,[s.spawn.x,s.spawn.y],1,15,1,11);
  assert.ok(inside.has("8,7"));
  assert.ok(inside.has("8,11"));
  assert.ok(!inside.has("5,6"));
  const back=s.portals[0];Object.assign(player,{x:8.5*t,y:12.25*t,facing:"down"});
  assert.equal(portalNear(s,player),back);back.open=true;
  assert.equal(walkedTravelDoor(s,player,player.x,player.y,w,new Set(["s"])),back);
  const outgoing=planDoorPassage(w,s,back,player,canOccupy);assert.ok(outgoing&&!outgoing.blocked);
  assert.equal(moveThroughPortal(w,player,s.portals[0]).id,"outside");
  assert.ok(canOccupy(w,player.x,player.y,11));
 }finally{globalThis.fetch=fetch;console.warn=warn;}
});
