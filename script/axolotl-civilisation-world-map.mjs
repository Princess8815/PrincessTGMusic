import {soloSpeed,soloMarchMillis} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {TROOPS,troopStats} from "./axolotl-civilisation-training.mjs?v=classic-parity-1";
import {ANCIENT_CITIES} from "./axolotl-civilisation-ancient.mjs";
export const WORLD_SIZE=320;
export const LEGACY_WORLD_SIZE=160;
export const TERRAIN_VERSION=2;
export const VECTOR_STEP=5;
export const CITY_SECTOR_SIZE=5;
export const CITY_SECTORS=WORLD_SIZE/CITY_SECTOR_SIZE;
export const MAX_ROUTE_MS=86400000;
const DEFAULT_CITY={x:16,y:16};
const points=[[86,85],[82,71],[70,82],[82,98],[101,63],[110,82],[82,115],[46,82],[82,35],[133,32]];
export const DUNGEON_TRAVEL_MS=60_000;
const distant=[[36,59],[122,94],[109,116],[57,116],[61,30],[135,105],[40,126],[117,129],[33,35],[24,18]];
const dungeonSites=(group,offset)=>Object.freeze(group.map(([x,y],i)=>Object.freeze({id:"s"+(offset+i+1),kind:"dungeon",x,y,level:i+1})));
export const DUNGEON_TILES=dungeonSites(points,0);
export const RETIRED_DUNGEON_TILES=dungeonSites(distant,10);
// Classic Age I valleys: the three wet/green habitats share Food.
export const RESOURCE_TERRAINS=Object.freeze(Object.fromEntries([
  ["forest","Forest","wood"],["hills","Hill","iron"],["desert","Desert","stone"],
  ["grassland","Grassland","food"],["lake","Lake","food"],["swamp","Swamp","food"],
  ["plains","Plains",null],
].map(([type,label,resource])=>[type,Object.freeze({label,resource})])));
export function legacyTerrainAt(x,y){
  const valley=Math.sin(y*.13)*12+68;
  if(Math.abs(x-valley)<2)return "water";
  const n=Math.sin(x*.14+y*.05)+Math.cos(y*.18-x*.08)+.3*Math.sin(x*2.8+y*1.9);
  const wet=Math.sin(x*.11-y*.07)+Math.cos(y*.105+x*.055);
  if(wet>1.45&&n<.4)return "lake";
  if((wet>.95||Math.abs(x-valley)<5)&&n<.45)return "swamp";
  if(n>.9)return "forest";
  if(n>.32||n< -1.6)return "hills";
  if(n< -.82&&wet<.45)return "desert";
  return wet>.05?"grassland":"plains";
}
function coordinateHash(x,y,salt=0){
  let h=Math.imul(x+0x9e37,0x1f123bb5)^Math.imul(y+0x85eb,0x05491333)^salt;
  h=Math.imul(h^(h>>>16),0x45d9f3b);
  h=Math.imul(h^(h>>>16),0x45d9f3b);
  return (h^(h>>>16))>>>0;
}
export function terrainAt(x,y){
  // Persistent narrow waterways; a full half of the remaining land is open Plains.
  const river=Math.sin(y*.13)*12+68;
  const tributary=214+Math.sin(y*.048)*16+Math.sin(y*.117)*5;
  if(Math.abs(x-river)<2||Math.abs(x-tributary)<1.45)return "water";
  const roll=coordinateHash(x,y,0x054512f7)/4294967296;
  if(roll<.50)return "plains";
  // Vary terrain probabilities gently by neighbourhood without hiding any
  // basic resource several sectors away from a newly placed city.
  const bias=(coordinateHash(Math.floor(x/9),Math.floor(y/9),0x68b27c74)%9-4)*.005;
  if(roll<.623+bias)return "forest";
  if(roll<.724+bias)return "hills";
  if(roll<.804+bias)return "desert";
  if(roll<.894+bias)return "grassland";
  if(roll<.947+bias)return "lake";
  return "swamp";
}
export const worldCoordinate=n=>Number.isInteger(n)&&n>=0&&n<WORLD_SIZE;
export function worldCity(tile=DEFAULT_CITY) {
  if(worldCoordinate(tile?.worldX)&&worldCoordinate(tile?.worldY))return {x:tile.worldX,y:tile.worldY};
  const x=tile?.x, y=tile?.y;
  const sector=n=>Number.isInteger(n)&&n>=0&&n<CITY_SECTORS;
  return {x:(sector(x)?x:DEFAULT_CITY.x)*CITY_SECTOR_SIZE+2,y:(sector(y)?y:DEFAULT_CITY.y)*CITY_SECTOR_SIZE+2};
}
const coordKey=(x,y)=>y*WORLD_SIZE+x;
const tileAt=(index,x,y)=>worldCoordinate(x)&&worldCoordinate(y)?index.get(coordKey(x,y)):undefined;
const indexAt=tiles=>new Map(tiles.map(site=>[coordKey(site.x,site.y),site]));
const dungeonIndex=indexAt(DUNGEON_TILES);
export const dungeonTile=(x,y)=>tileAt(dungeonIndex,x,y);
const cityPoints=[[76,77],[94,83],[86,67],[58,77],[95,100],[105,64],[76,118],[121,104],[49,49],[144,130]];
const classicBarbarians=Object.freeze(cityPoints.map(([x,y],i)=>
  Object.freeze({id:"b"+(i+1),kind:"barbarian",level:i+1,x,y})));
const legacyBattleIndex=indexAt([...DUNGEON_TILES,...RETIRED_DUNGEON_TILES,...classicBarbarians]);
function additionalBarbarians(){
  const result=[], occupied=new Set([...DUNGEON_TILES,...classicBarbarians,...ANCIENT_CITIES].map(site=>coordKey(site.x,site.y)));
  // Keep the original quadrant clear for old settlements and valley holdings.
  // Pick two of every three 32x32 patches across the three frontiers.
  let patch=0;
  for(let row=0;row<10;row++)for(let col=0;col<10;col++){
    if(row<5&&col<5)continue;
    if(patch++%3===2)continue;
    const originX=col*32,originY=row*32, salt=504630+result.length;
    let chosen=null;
    for(let j=0;j<676;j++){
      const offset=(coordinateHash(originX,originY,salt)%676+j*21)%676;
      const x=originX+3+offset%26,y=originY+3+Math.floor(offset/26), key=coordKey(x,y);
      if(occupied.has(key)||terrainAt(x,y)==="water"||(x%CITY_SECTOR_SIZE===2&&y%CITY_SECTOR_SIZE===2))continue;
      chosen={x,y};occupied.add(key);break;
    }
    if(!chosen)throw new Error("No free Barbarian City site in a world region.");
    const i=result.length;
    result.push(Object.freeze({id:"b"+(i+11),kind:"barbarian",level:1+(i*7)%10,...chosen}));
  }
  return result;
}
export const BARBARIAN_TILES=Object.freeze([...classicBarbarians,...additionalBarbarians()]);
const barbarianIds=new Map(BARBARIAN_TILES.map(site=>[site.id,site]));
const battleIndex=indexAt([...DUNGEON_TILES,...BARBARIAN_TILES]);
const retiredDungeonIndex=indexAt(RETIRED_DUNGEON_TILES);
export const barbarianTile=id=>barbarianIds.get(id);
export const battleTile=(x,y)=>tileAt(battleIndex,x,y);
export const expeditionRouteTile=(x,y)=>battleTile(x,y)??tileAt(retiredDungeonIndex,x,y);
export function resourceLevelAt(x,y){
  if(!worldCoordinate(x)||!worldCoordinate(y))return 0;
  // Keep the same per-coordinate level used by old saves.
  let hash=Math.imul(x+1,0x1f123bb5)^Math.imul(y+1,0x05491333);
  hash=Math.imul(hash^(hash>>>16),0x45d9f3b);
  return 1+((hash^(hash>>>16))>>>0)%10;
}
function terrainTile(x,y,city,index,typeAt){
  if(!worldCoordinate(x)||!worldCoordinate(y)||tileAt(index,x,y))return null;
  const home=worldCity(city);
  if(x===home.x&&y===home.y)return null;
  const type=typeAt(x,y),meta=RESOURCE_TERRAINS[type];
  return meta?{id:"r"+x+"-"+y,kind:"resource",x,y,type,level:resourceLevelAt(x,y),...meta}:null;
}
export function resourceTile(x,y,city){
  return terrainTile(x,y,city,battleIndex,terrainAt);
}
export function legacyResourceTile(x,y,city){
  return x<LEGACY_WORLD_SIZE&&y<LEGACY_WORLD_SIZE?terrainTile(x,y,city,legacyBattleIndex,legacyTerrainAt):null;
}
export const worldDistance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
export function marchQuote(state,troops,origin,target) {
  if(!worldCoordinate(origin?.x)||!worldCoordinate(origin?.y))return null;
  const gather=target?.kind==="resource", city={worldX:origin.x,worldY:origin.y};
  const site=!gather&&battleTile(target?.x,target?.y);
  if(gather?!resourceTile(target?.x,target?.y,city)?.resource:!site)return null;
  const moving=TROOPS.filter(t=>(troops[t.id]??0)>0).map(t=>({troop:t,speed:troopStats(state,t).speed})).sort((a,b)=>a.speed-b.speed);
  if(!moving.length)return null;
  const {troop,speed}=moving[0],distance=worldDistance(origin,target);
  // Distance / slowest troop's effective speed; scale legacy speed units so a nearby 5-tile Warrior trip takes one minute.
  const travelMs=site?.kind==="dungeon"?DUNGEON_TRAVEL_MS:soloMarchMillis(state,Math.max(gather?30_000:1000,Math.ceil(distance*2400/speed)*1000));
  return {distance,slowest:troop.id,speed,travelMs};
}
export function restoreRoute(raw,level,arrivesAt) {
  const tile=raw&&expeditionRouteTile(raw.toX,raw.toY);
  if(!tile||tile.level!==level||
    !worldCoordinate(raw.fromX)||!worldCoordinate(raw.fromY)||!Number.isSafeInteger(raw.departedAt)||raw.departedAt<=0||
    !Number.isSafeInteger(raw.travelMs)||raw.travelMs<1000||raw.travelMs>MAX_ROUTE_MS||raw.departedAt+raw.travelMs!==arrivesAt)return null;
  const {fromX,fromY,toX,toY,departedAt,travelMs}=raw;
  return {fromX,fromY,toX,toY,departedAt,travelMs};
}

export function restoreResourceRoute(raw,arrivesAt) {
  if(!raw||!worldCoordinate(raw.fromX)||!worldCoordinate(raw.fromY)||
    !Number.isSafeInteger(raw.departedAt)||raw.departedAt<=0||
    !Number.isSafeInteger(raw.travelMs)||raw.travelMs<3_000||raw.travelMs>MAX_ROUTE_MS||
    !Number.isSafeInteger(arrivesAt)||raw.departedAt+raw.travelMs!==arrivesAt)return null;
  const city={worldX:raw.fromX,worldY:raw.fromY};
  if(raw.terrainVersion!==undefined&&raw.terrainVersion!==1&&raw.terrainVersion!==TERRAIN_VERSION)return null;
  const site=raw.terrainVersion===TERRAIN_VERSION?resourceTile(raw.toX,raw.toY,city):legacyResourceTile(raw.toX,raw.toY,city);
  if(!site?.resource)return null;
  const {fromX,fromY,toX,toY,departedAt,travelMs}=raw;
  return {fromX,fromY,toX,toY,departedAt,travelMs,...(raw.terrainVersion===TERRAIN_VERSION?{terrainVersion:TERRAIN_VERSION}:{})};
}
