import test from "node:test";
import assert from "node:assert/strict";
import {WORLD_SIZE,RESOURCE_TERRAINS,DUNGEON_TILES,BARBARIAN_TILES,terrainAt,worldCity,resourceTile} from "../script/axolotl-civilisation-world-map.mjs";

test("the full map has all classic valley types and all ten levels, including plains",()=>{
  const seen=new Map(Object.keys(RESOURCE_TERRAINS).map(type=>[type,new Set()]));
  for(let y=0;y<WORLD_SIZE;y++)for(let x=0;x<WORLD_SIZE;x++){
    const tile=resourceTile(x,y);
    if(!tile)continue;
    assert.equal(tile.type,terrainAt(x,y));
    assert.ok(tile.level>=1&&tile.level<=10);
    assert.deepEqual(tile,resourceTile(x,y));
    seen.get(tile.type).add(tile.level);
  }
  for(const [type,levels] of seen)assert.equal(levels.size,10,type);
  assert.deepEqual(Object.fromEntries(Object.entries(RESOURCE_TERRAINS).map(([type,{resource}])=>[type,resource])),{
    forest:"wood",hills:"iron",desert:"stone",grassland:"food",lake:"food",swamp:"food",plains:null,
  });
});

test("city, dungeon, barbarian, river, and invalid tiles do not become resource sites",()=>{
  for(const {x,y} of [...DUNGEON_TILES,...BARBARIAN_TILES,worldCity()])assert.equal(resourceTile(x,y),null);
  const city={x:4,y:4}, {x,y}=worldCity(city);
  assert.ok(resourceTile(x,y));
  assert.equal(resourceTile(x,y,city),null);
  assert.equal(terrainAt(68,0),"water");
  assert.equal(resourceTile(68,0),null);
  assert.equal(resourceTile(-1,0),null);
  assert.equal(resourceTile(WORLD_SIZE,0),null);
});
