import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {addMountainBatCave,BAT_CAVE,batTrailPath,drawBatCaveDetails} from "../rpg/script/mountain-bat-cave.js";
import {BAT_CAVE_MOUTH,BAT_CAVE_RETURN,BAT_CAVE_JUNCTION,installSummitTerrain,mountainHeight} from "../rpg/script/mountain-terrain.js";
import {areaAtGlobal,elevationAtGlobal} from "../rpg/script/expedition.js";
import {groundHeight,slopeAt} from "../rpg/script/landscape-3d.js";
import {WALK_GRADE,SLIDE_GRADE} from "../rpg/script/slope-physics.js";
import {createEnemies} from "../rpg/script/combat.js";
import {validMonster} from "../rpg/script/monster-config.js";
import {validLootTable} from "../rpg/script/loot-tables.js";
import {moveThroughPortal,portalMembershipAllowed,portalNear,isTravelDoor} from "../rpg/script/house.js";
import {canOccupy} from "../rpg/script/world.js";
import {caveModel,entranceKind} from "../rpg/script/dungeon-approach.js";

const json=name=>JSON.parse(readFileSync(new URL("../rpg/json/"+name+".json",import.meta.url)));
const mockWorld=()=>{
 const w={id:"outside",tileSize:32,interiors:{},tiles:[],portals:[],returnPoints:{},buildings:[],objects:[],elevationAt:(x,z)=>mountainHeight(x,z,elevationAtGlobal(x,z))};
 installSummitTerrain(w);
 w.visualTile=(x,z)=>w.combatTerrain.get(x+","+z)??"G";
 return w;
};
const center=(n,w)=> (n+.5)*w.tileSize;

test("cave has a public walkable approach spur off the existing summit trail",()=>{
 const w=mockWorld();addMountainBatCave(w);
 const {x}=BAT_CAVE_MOUTH;
 assert.equal(w.combatTerrain.get((x+1)+","+BAT_CAVE_JUNCTION.y),"P");
 for(let z=BAT_CAVE_MOUTH.y;z<=BAT_CAVE_JUNCTION.y;z++){
  assert.equal(w.combatTerrain.get(x+","+z),"P");
  assert.equal(areaAtGlobal(x+.5,z+.5).memberOnly,false);
  assert.ok(canOccupy(w,center(x,w),center(z,w),10),[x,z]);
  assert.equal(batTrailPath(w,x,z).id,"dirt");
 }
 const h=(x,z)=>groundHeight(w,x,z);
 for(let z=BAT_CAVE_MOUTH.y+.5;z<=BAT_CAVE_JUNCTION.y+.5;z+=.1){
  const g=slopeAt(h,x+.5,z);assert.ok(Math.abs(g.dz)<=WALK_GRADE&&g.grade<SLIDE_GRADE,JSON.stringify({z,g}));
 }
 w.assetPaths=new Map([[x+","+BAT_CAVE_JUNCTION.y,{id:"gravel",rotation:1}]]);
 assert.equal(batTrailPath(w,x,BAT_CAVE_MOUTH.y).id,"gravel");
});

test("bats and exits are reachable by the regular collision and portal systems",()=>{
 const w=mockWorld(),c=addMountainBatCave(w);
 assert.equal(addMountainBatCave(w),c);
 assert.equal(w.portals.length,1);
 assert.equal(c.tiles.length,c.height);assert.ok(c.tiles.every(row=>row.length===c.width));
 for(const flag of ["dungeon","mine","customMineFloor","paidRequired"])assert.ok(!c[flag]);
 const [entry]=w.portals,p={mapId:"outside",x:center(entry.x,w),y:center(entry.y,w),facing:"up",paidMembership:false};
 assert.ok(portalMembershipAllowed(w,p,entry));assert.equal(isTravelDoor(w,entry,w),false);assert.equal(portalNear(w,p),entry);
 assert.equal(moveThroughPortal(w,p,entry),c);
 assert.equal(p.mapId,BAT_CAVE);
 const walk=(x,y)=>canOccupy(c,center(x,c),center(y,c),10);
 const q=[[c.spawn.x,c.spawn.y]],seen=new Set();
 for(let i=0;i<q.length;i++){const [x,y]=q[i],k=x+","+y;if(seen.has(k)||!walk(x,y))continue;seen.add(k);q.push([x-1,y],[x+1,y],[x,y-1],[x,y+1]);}
 const [exit]=c.portals;assert.ok(seen.has(exit.x+","+exit.y));
 const monsters=json("monsters"),loot=json("loot-tables");
 assert.ok(validMonster("ridge_bat",monsters.ridge_bat));
 assert.ok(validLootTable(monsters.ridge_bat.lootTable,loot[monsters.ridge_bat.lootTable],json("items")));
 const bats=createEnemies(c,monsters);
 assert.equal(bats.length,6);assert.ok(bats.every(e=>!e.boss&&e.def.appearance==="bat"));
 assert.ok(c.enemySpawns.every(b=>seen.has(b.x+","+b.y)));
 p.x=center(exit.x,c);p.y=center(exit.y,c);p.facing="down";assert.equal(portalNear(c,p),exit);
 assert.equal(moveThroughPortal(w,p,exit),w);assert.equal(p.mapId,"outside");
 assert.equal(p.x,center(BAT_CAVE_RETURN.x,w));assert.equal(p.y,center(BAT_CAVE_RETURN.y,w));
 assert.ok(canOccupy(w,p.x,p.y,10));
});

test("the carved entrance and cave fixtures use supported renderer geometry",()=>{
 const w=mockWorld(),c=addMountainBatCave(w),pieces=[];
 const add=(...args)=>pieces.push(args);
 const kind=entranceKind(w.portals[0]);assert.equal(kind,"bat-cave");
 caveModel(add,0,0,0,kind);drawBatCaveDetails(add,()=>0,()=>true);
 assert.ok(pieces.length>=40);
 assert.ok(pieces.every(([type,color,...points])=>["rock","ball","glow-ball","cylinder","box"].includes(type)&&points.every(Number.isFinite)));
 assert.ok(c.tiles[0].includes("#"));
});
