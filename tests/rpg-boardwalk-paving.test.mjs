import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {loadWorld,terrainAt} from "../rpg/script/world.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
import {MinimapTerrain} from "../rpg/script/maps.js";
import {PATH_PRESETS,prepareWorldAssets} from "../rpg/script/world-assets.js";

test("real streamed Boardwalk pavement does not revert to grass and minimap colors match its materials",async()=>{
 const fetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const world=await loadWorld({placements:false}),t=world.tileSize,park=world.outdoorBoardwalk;
  const player={mapId:"outside",x:(park.x+34.5)*t,y:(park.y+70.5)*t,paidMembership:false,boardwalkRailVisit:true};
  prepareWorldAssets(world);const stream=new ExpeditionWindow(world);stream.attach(player,{deferLadders:true});
  assert.ok(park.paths.size>500);
  for(const [key,path] of park.paths){
   const [x,z]=key.split(",").map(Number);
   // Water edits may legitimately replace a surface; each current authored park
   // path is dry and streams identically through the HUD and world renderer.
   assert.equal(world.visualTile(x,z),"P",key+" "+path.id+" visual path");
   assert.equal(world.streamGroundTile(x,z),"P",key+" physical path");
   assert.equal(terrainAt(world,(x+.5)*t,(z+.5)*t).name,"Path");
   assert.equal(stream.treeTile(x,z),null);
   assert.equal(stream.rockTile(x,z),null);
  }
  const ctx={fillRect(){this.drawn=this.fillStyle;}},canvas={getContext:()=>ctx};
  const map=new MinimapTerrain(canvas);
  for(const kind of ["wood","brick","cobble"]){
   const [[key,path]]=Array.from(park.paths).filter(([,v])=>v.id===kind);
   const [x,z]=key.split(",").map(Number);
   map.draw(world,x,z,200,0,6);
   const preset=PATH_PRESETS.find(p=>p.id===path.id);
   assert.equal(ctx.drawn,"#"+preset.color.toString(16).padStart(6,"0"),kind);
  }
  const [x,z]=[park.x-30,park.y-30],key=x+","+z;
  world.combatTerrain.set(key,"P");
  assert.notEqual(world.visualTile(x,z),"P","unrelated authored districts keep their existing terrain behavior");
  assert.notEqual(world.streamGroundTile(x,z),"P");
 }finally{globalThis.fetch=fetch;console.warn=warn;}
});
