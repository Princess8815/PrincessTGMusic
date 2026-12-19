import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld,canOccupy,regionAt} from "../rpg/script/world.js";
import {questStartArea} from "../rpg/script/quest-log.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {walkHeight} from "../rpg/script/landscape-3d.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {moveThroughPortal,planDoorPassage,portalNear,walkedTravelDoor} from "../rpg/script/house.js";
import {boundaryDoor,enclosedBuilding,interiorWall,CEILING_HEIGHT} from "../rpg/script/interior-shell-3d.js";
import {interiorStyle} from "../rpg/script/building-style-3d.js";
import {LIBRARY_BOOKS,libraryCase,libraryShelfNear} from "../rpg/script/willowfin-library-books.js";
import {LIBRARY,LIBRARY_ENTRY,LIBRARIAN,RUNE_RELICS,RUNE_RUINS_NAME,RUNE_RUINS_BOUNDS,drawRuneRuin,runeTrailWear,drawWillowfinLibrary} from "../rpg/script/missing-rune-world.js";

test("the ruined quest sites and library can be reached on foot and library returns safely",async()=>{
 const fetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),t=w.tileSize;
  assert.ok(w.recipes.quest_focus_spindle);assert.ok(!w.recipes.quest_vey_enchanted_staff);
  const player={mapId:"outside",x:32.5*t,y:33.5*t,radius:11,paidMembership:false};
  prepareWorldAssets(w);new ExpeditionWindow(w).attach(player,{deferLadders:true});
  const reachable=(s,start,minX,maxX,minZ,maxZ,checkGrade=false)=>{
   const queue=[start],seen=new Map([[start.join(","),0]]);
   for(const [x,z] of queue)for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const a=x+dx,b=z+dz,key=a+","+b;
    if(a<minX||a>maxX||b<minZ||b>maxZ||seen.has(key)||!canOccupy(s,(a+.5)*t,(b+.5)*t,11))continue;
    if(checkGrade&&Math.abs(walkHeight(s,a+.5,b+.5)-walkHeight(s,x+.5,z+.5))>.31)continue;
    seen.set(key,1+seen.get(x+","+z));queue.push([a,b]);
   }
   return seen;
  };
  assert.equal(questStartArea(w,"the_missing_rune"),RUNE_RUINS_NAME);
  assert.ok(w.outdoorBoardwalk);
  assert.equal(questStartArea(w,"boardwalk_last_lantern"),"Starlight Boardwalk");
  assert.equal(questStartArea(w,"mayors_rat_problem"),w.interiors.townhall.name);
  assert.equal(questStartArea(w,"fishermens_lost_rod"),"Willowfin Village");
  const outside=reachable(w,[32,33],0,49,-32,36,true);
  const veyRoute=reachable(w,[31,23],0,48,-31,25,true);
  const b=RUNE_RUINS_BOUNDS;
  for(const house of w.buildings){
   const gapX=Math.max(0,b.startX-house.x-(house.width??1),house.x-b.endX);
   const gapY=Math.max(0,b.startY-house.y-(house.height??1),house.y-b.endY);
   assert.ok(Math.hypot(gapX,gapY)>=22,"ruins must be far from every building: "+(house.id??house.type));
  }
  for(const relic of RUNE_RELICS){
   const o=w.objects.find(x=>x.id===relic.id);
   assert.deepEqual([o.x,o.y],[relic.x,relic.y]);
   assert.match(w.visualTile(o.x,o.y),/^[GL]$/);
   assert.equal(regionAt(w,(o.y+.5)*t,(o.x+.5)*t),RUNE_RUINS_NAME);
   assert.ok(o.y<=-22,"the ruins must sit beyond the northwestern ridge, not on the city edge");
   const approaches=[[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dz])=>veyRoute.get((o.x+dx)+","+(o.y+dz))).filter(Number.isFinite);
   assert.ok(approaches.length&&Math.min(...approaches)>=55,"walk to the relic from Vey should lead well out of town");

   assert.ok([[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dz])=>outside.has((o.x+dx)+","+(o.y+dz))),o.id);
  }
  const court=reachable(w,[7,-22],3,9,-25,-21);
  assert.ok(court.has("5,-23")&&court.has("8,-23"),"both chambers open into the same walkable courtyard");
  for(const wall of w.runeRuinWalls)assert.equal(canOccupy(w,wall.x*t,wall.y*t,11),false,"visible masonry must block walking");
  const stone=[];
  drawRuneRuin((...part)=>stone.push(part),RUNE_RELICS[0],()=>0);
  assert.ok(stone.filter(p=>p[0]==="box"&&p[3]>.75).length>=10,"multiple standing masonry courses should render");
  assert.ok(stone.some(p=>p[2]<5)&&stone.some(p=>p[2]>9),"a single ruin model spans both wings");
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
  const titles=new Set(),approaches=[[0,1,"up"],[0,-1,"down"],[1,0,"left"],[-1,0,"right"]];
  assert.equal(interiorStyle(s),"library");
  assert.equal(s.roomTerrain.get("0,6"),"w","library perimeter is not cavern stone");
  assert.equal(canOccupy(s,.5*t,6.5*t,11),false);
  for(let z=1;z<12;z++)for(let x=1;x<16;x++)if(libraryCase(x,z)){
   const available=approaches.filter(([dx,dz])=>inside.has((x+dx)+","+(z+dz)));
   assert.ok(available.length,"there is a walkable approach to "+x+","+z);
   const [dx,dz,facing]=available[0],at={x:(x+dx+.5)*t,y:(z+dz+.5)*t,facing};
   const shelf=libraryShelfNear(s,at);
   assert.deepEqual([shelf?.x,shelf?.z],[x,z]);
   titles.add(shelf.book.title);
  }
  assert.equal(titles.size,3);
  assert.equal(libraryShelfNear(s,{x:8.5*t,y:7.5*t,facing:"up"}),null,"Elowen's approach is not a bookcase");
  assert.equal(libraryShelfNear(w,player),null,"outside the library the same coords cannot open a book");
  const wall=[];
  interiorWall((...args)=>wall.push(args),s,"library",0,6,0,"first");
  assert.equal(wall.length,5);
  assert.ok(wall.every(p=>p[0]==="box"&&p[5]===1&&p[7]===1),"solid finished panels");
  assert.ok(Math.abs(wall.at(-1)[3]+wall.at(-1)[6]/2-CEILING_HEIGHT)<1e-8);
  const decor=[];
  drawWillowfinLibrary((...parts)=>decor.push(parts),s,"top");
  assert.ok(!decor.some(p=>p[0]==="glow-ball"),"top view does not hang lamps in open air");
  const back=s.portals[0];Object.assign(player,{x:8.5*t,y:12.25*t,facing:"down"});
  assert.equal(portalNear(s,player),back);back.open=true;
  assert.equal(walkedTravelDoor(s,player,player.x,player.y,w,new Set(["s"])),back);
  const outgoing=planDoorPassage(w,s,back,player,canOccupy);assert.ok(outgoing&&!outgoing.blocked);
  assert.equal(moveThroughPortal(w,player,s.portals[0]).id,"outside");
  assert.ok(canOccupy(w,player.x,player.y,11));
 }finally{globalThis.fetch=fetch;console.warn=warn;}
});

test("the ruin trail is worn into the hillside with feathered edges and no raised planks",()=>{
 const sample=runeTrailWear(7,-22,23,-3);
 assert.ok(sample(20.5,-16)>.7);
 assert.ok(sample(7.2,-20.5)>.65);
 assert.ok(sample(21.5,-3.53)<.1,"the trail fades into grass at the village end");
 const edge=sample(20.86,-16);
 assert.ok(edge>0&&edge<sample(20.5,-16));
 assert.equal(sample(22,-16),0);
 assert.equal(runeTrailWear(40,40,48,48),null);
 const local=runeTrailWear(16,-16,24,-8);
 assert.equal(local(20.5,-16),sample(20.5,-16),"no color seam at a chunk edge");
 drawRuneRuin((_,__,x,y,z)=>assert.ok(z<-20,"ruin geometry does not create the trail"),RUNE_RELICS[0],()=>0);
});

test("three distinct Willowfin shelf stories have four full pages each",()=>{
 assert.equal(new Set(LIBRARY_BOOKS.map(b=>b.title)).size,3);
 for(const book of LIBRARY_BOOKS){
  assert.ok(book.author);
  assert.equal(book.pages.length,4);
  assert.ok(book.pages.every(p=>p.split(/\s+/).length>=35));
 }
 assert.match(LIBRARY_BOOKS[0].pages.join(" "),/Healy, the green axolotl/);
});
