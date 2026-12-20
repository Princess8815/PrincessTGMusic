import test from "node:test";
import assert from "node:assert/strict";
import {ANCIENT_CITIES} from "../script/axolotl-civilisation-ancient.mjs";
import {WORLD_SIZE,CITY_SECTORS,TERRAIN_VERSION,worldCity,worldCoordinate,legacyTerrainAt,legacyResourceTile,
 terrainAt,resourceLevelAt,resourceTile,restoreResourceRoute,BARBARIAN_TILES,DUNGEON_TILES,barbarianTile,battleTile,dungeonTile}
 from "../script/axolotl-civilisation-world-map.mjs";
const coord=({x,y})=>x+","+y;
test("world doubles in each direction without shifting existing city or dungeon coordinates",()=>{
 assert.equal(WORLD_SIZE,320);assert.equal(CITY_SECTORS,64);
 assert.deepEqual(worldCity({x:16,y:16}),{x:82,y:82});
 assert.deepEqual(worldCity({x:31,y:31}),{x:157,y:157});
 assert.deepEqual(worldCity({x:63,y:63}),{x:317,y:317});
 assert.deepEqual(worldCity({worldX:319,worldY:318}),{x:319,y:318});assert.ok(!worldCoordinate(320));
 assert.deepEqual(BARBARIAN_TILES.slice(0,10).map(coord),["76,77","94,83","86,67","58,77","95,100","105,64","76,118","121,104","49,49","144,130"]);
 assert.deepEqual(DUNGEON_TILES.map(coord),["86,85","82,71","70,82","82,98","101,63","110,82","82,115","46,82","82,35","133,32","36,59","122,94","109,116","57,116","61,30","135,105","40,126","117,129","33,35","24,18"]);
 for(const site of DUNGEON_TILES)assert.equal(dungeonTile(site.x,site.y),site);
 assert.equal(battleTile(320,0),undefined);
});
test("Plains make up about half the world and resources of each kind are scattered in every quadrant",()=>{
  const counts=Array.from({length:4},()=>({}));
  for(let x=0;x<WORLD_SIZE;x++)for(let y=0;y<WORLD_SIZE;y++){
    const patch=counts[Math.floor(x/160)*2+Math.floor(y/160)],t=terrainAt(x,y);
    patch[t]=(patch[t]??0)+1;
  }
  for(const patch of counts){
    assert.ok(patch.plains>160*160*.46&&patch.plains<160*160*.51);
    for(const t of ["forest","hills","desert","grassland","lake","swamp","water"])
      assert.ok(patch[t]>350,t);
  }
  assert.equal(legacyTerrainAt(10,10),"forest");
  assert.equal(legacyTerrainAt(154,154),"grassland");
  assert.equal(legacyTerrainAt(90,60),"plains");
  assert.equal(resourceLevelAt(10,10),10);
  assert.equal(resourceLevelAt(90,60),7);
  assert.equal(legacyResourceTile(10,10).level,resourceLevelAt(10,10));
  assert.equal(legacyResourceTile(320,90),null);
});
test("new Barbarian cities each take a separate world patch without touching Ancient or old battles",()=>{
 const expanded=BARBARIAN_TILES.slice(10);
 const oldCoords=new Set([...ANCIENT_CITIES,...DUNGEON_TILES,...BARBARIAN_TILES.slice(0,10)].map(coord));
 assert.equal(expanded.length,50);
 assert.equal(new Set(expanded.map(b=>[b.x,b.y].map(v=>Math.floor(v/32)).join())).size,50);
 for(let i=0;i<expanded.length;i++){
   const site=expanded[i];assert.equal(site.id,"b"+(i+11));assert.ok(!oldCoords.has(coord(site)));
   assert.equal(barbarianTile(site.id),site);assert.equal(battleTile(site.x,site.y),site);
   assert.notEqual(terrainAt(site.x,site.y),"water");
   assert.ok(site.x>=160||site.y>=160,"no new sites in the original quadrant");
 }
 for(let level=1;level<=10;level++)assert.equal(BARBARIAN_TILES.filter(b=>b.level===level).length,6);
});
test("resource march routes recognize older targets and newer exact founding coordinates",()=>{
 let old;
 for(let x=0;x<160&&!old;x++)for(let y=0;y<160;y++)if(legacyResourceTile(x,y)?.resource&&!resourceTile(x,y)?.resource){old={x,y};break;}
 assert.ok(old);
 let expansion;
 for(let x=315;x<320&&!expansion;x++)for(let y=315;y<320;y++)if(resourceTile(x,y)?.resource){expansion={x,y};break;}
 assert.ok(expansion);
 const route={fromX:82,fromY:82,toX:old.x,toY:old.y,departedAt:100000,travelMs:30000};
 assert.deepEqual(restoreResourceRoute(route,130000),route);
 assert.equal(restoreResourceRoute({...route,terrainVersion:TERRAIN_VERSION},130000),null);
 const newRoute={fromX:317,fromY:318,toX:expansion.x,toY:expansion.y,departedAt:100000,travelMs:30000,terrainVersion:TERRAIN_VERSION};
 assert.deepEqual(restoreResourceRoute(newRoute,130000),newRoute);
 assert.equal(restoreResourceRoute({...newRoute,terrainVersion:undefined},130000),null);
});
