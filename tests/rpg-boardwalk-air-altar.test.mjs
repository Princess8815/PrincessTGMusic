import {runeTrailWear} from "../rpg/script/missing-rune-world.js";
import {readFile} from "node:fs/promises";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import test from "node:test";
import assert from "node:assert/strict";
import {addNorthernCity,cityTile} from "../rpg/script/northern-city.js";
import {addThemePark,themeParkTrailPath,THEME_PARK,outdoorParkContains} from "../rpg/script/theme-park-world.js";
import {ExpeditionWindow,areaAtGlobal,elevationAtGlobal,sampleTile,toAtlasAxis,HOME_X,HOME_Y} from "../rpg/script/expedition.js";
import {access} from "../rpg/script/world-atlas.js";
import {canOccupy,loadWorld} from "../rpg/script/world.js";
import {groundHeight,slopeAt} from "../rpg/script/landscape-3d.js";
import {WALK_GRADE} from "../rpg/script/slope-physics.js";
import {moveThroughPortal,portalNear} from "../rpg/script/house.js";
import {
 BOARDWALK_AIR_ALTAR,BOARDWALK_AIR_RETURN,
 applyArcaneAltarEdit,arcaneLocatorTarget,installStarterAirAltar,
} from "../rpg/script/arcane-altars.js";

function boardwalkWorld(){
 const w={id:"outside",tileSize:48,interiors:{},returnPoints:{},objects:[],portals:[],buildings:[],regions:[],tiles:[],elevationAt:elevationAtGlobal,alwaysStarterAir:true};
 w.visualTile=(x,z)=>w.combatTerrain?.get(x+","+z)??cityTile(x,z)??sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(z+.5,HOME_Y),{});
 w.accessTile=(x,z)=>!access(areaAtGlobal(x+.5,z+.5),{paidMembership:false});
 addNorthernCity(w);addThemePark(w);installStarterAirAltar(w);
 return w;
}

test("the starter Air Altar stays at its original coordinates when Boardwalk moves",()=>{
 const w=boardwalkWorld(),{x,y}=BOARDWALK_AIR_ALTAR,arrival=BOARDWALK_AIR_RETURN,t=w.tileSize;
 assert.deepEqual({x,y},{x:16,y:-36});
 assert.deepEqual(arrival,{x:16,y:-37});
 assert.equal(outdoorParkContains(w,x,y,20),false);
 assert.ok(!w.interiors[THEME_PARK]);
 const wear=runeTrailWear(12,-41,33,-32);
 assert.ok(wear(20.5,-38.45)>.45,"soft dirt trail follows the bend");
 assert.equal(wear(12.5,-37.5),0,"no dead-end strip to the old gate");
 assert.equal(themeParkTrailPath(w,20,-39),null,"no flat path mesh by the altar");
 for(const p of [{x,y:arrival.y-1},arrival,BOARDWALK_AIR_ALTAR]){
  assert.ok(w.accessTile(p.x,p.y),"free-player access");
  assert.ok(canOccupy(w,(p.x+.5)*t,(p.y+.5)*t,11),"clear walking space");
  assert.ok(slopeAt((a,b)=>groundHeight(w,a,b),p.x+.5,p.y+.5).grade<WALK_GRADE,"gentle approach");
 }
 const player={mapId:"outside",x:(arrival.x+.5)*t,y:(arrival.y+.7)*t,facing:"down",arcaneLocator:"air"};
 const locator=arcaneLocatorTarget(w,player),p=portalNear(w,player);
 assert.deepEqual([locator.tileX,locator.tileY,locator.mapId],[x,y,"outside"]);
 assert.equal(p.target,"arcane-altar-air");
 const inside=moveThroughPortal(w,player,p,{inventory:{count:id=>Number(id==="rune_locator_air")}});
 assert.equal(inside.id,"arcane-altar-air");
 assert.equal(moveThroughPortal(w,player,inside.portals[0]),w);
 assert.deepEqual([player.x,player.y],[(arrival.x+.5)*t,(arrival.y+.5)*t]);
 assert.deepEqual(w.returnPoints[p.target],arrival);
});

test("a replayed legacy Air Altar follows the relocation without overriding later editor moves",()=>{
 const w=boardwalkWorld(),allow=()=>"",player={arcaneLocator:"air"};
 const asset={id:"air",uid:"legacy",action:"place",x:34,y:22};
 assert.ok(applyArcaneAltarEdit(w,asset,allow));
 assert.equal(w.portals.filter(p=>p.arcaneAltar==="air").length,1);
 assert.deepEqual(w.returnPoints["arcane-altar-air"],BOARDWALK_AIR_RETURN);
 assert.equal(arcaneLocatorTarget(w,player).tileX,BOARDWALK_AIR_ALTAR.x);
 assert.ok(applyArcaneAltarEdit(w,{...asset,uid:"custom",action:"move",source:"arcane-altar-air",x:38,y:25},allow));
 assert.equal(arcaneLocatorTarget(w,player).tileX,38);
 assert.equal(arcaneLocatorTarget(w,player).tileY,25);
 assert.ok(applyArcaneAltarEdit(w,{...asset,uid:"remove",action:"remove",source:"arcane-altar-air"},allow));
 assert.equal(w.portals.filter(p=>p.arcaneAltar==="air").length,1);
 assert.deepEqual(w.returnPoints["arcane-altar-air"],BOARDWALK_AIR_RETURN);
});


test("the actual streamed world has no rock or tree on the Air Altar approach or exit",async()=>{
 const fetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),t=w.tileSize,{x,y}=BOARDWALK_AIR_ALTAR;
  const player={mapId:"outside",x:(x+.5)*t,y:(y+.5)*t,radius:11,paidMembership:false};
  prepareWorldAssets(w);new ExpeditionWindow(w).attach(player,{deferLadders:true});
  const points=[[x,y-2],[x,y-1],[x,y]];
  for(const [tx,z] of points){
   assert.match(w.visualTile(tx,z),/^[GLP]$/);
   assert.ok(canOccupy(w,(tx+.5)*t,(z+.5)*t,11),tx+","+z);
   assert.ok(slopeAt((a,b)=>groundHeight(w,a,b),tx+.5,z+.5).grade<WALK_GRADE);
  }
 }finally{globalThis.fetch=fetch;console.warn=warn;}
});
