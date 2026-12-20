import {TROOPS,troopStats} from "./axolotl-civilisation-training.mjs";
export const WORLD_SIZE=160;
export const VECTOR_STEP=5;
export const CITY_SECTOR_SIZE=5;
export const MAX_ROUTE_MS=86400000;
const DEFAULT_CITY={x:16,y:16};
const points=[[86,85],[82,71],[70,82],[82,98],[101,63],[110,82],[82,115],[46,82],[82,35],[133,32]];
const distant=[[36,59],[122,94],[109,116],[57,116],[61,30],[135,105],[40,126],[117,129],[33,35],[24,18]];
export const DUNGEON_TILES=Object.freeze([points,distant].flatMap((group,copy)=>group.map(([x,y],i)=>
  Object.freeze({id:"s"+(copy*10+i+1),x,y,level:i+1}))));
// Classic Age I valleys: the three wet/green habitats share Food.
export const RESOURCE_TERRAINS=Object.freeze(Object.fromEntries([
  ["forest","Forest","wood"],["hills","Hill","iron"],["desert","Desert","stone"],
  ["grassland","Grassland","food"],["lake","Lake","food"],["swamp","Swamp","food"],
  ["plains","Plains",null],
].map(([type,label,resource])=>[type,Object.freeze({label,resource})])));
export function terrainAt(x,y){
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
export const worldCoordinate=n=>Number.isInteger(n)&&n>=0&&n<WORLD_SIZE;
export function worldCity(tile=DEFAULT_CITY) {
  if(worldCoordinate(tile?.worldX)&&worldCoordinate(tile?.worldY))return {x:tile.worldX,y:tile.worldY};
  const x=tile.x, y=tile.y;
  const valid=n=>Number.isInteger(n)&&n>=0&&n<32;
  return {x:(valid(x)?x:16)*CITY_SECTOR_SIZE+2,y:(valid(y)?y:16)*CITY_SECTOR_SIZE+2};
}
export const dungeonTile=(x,y)=>DUNGEON_TILES.find(tile=>tile.x===x&&tile.y===y);
const cityPoints=[[76,77],[94,83],[86,67],[58,77],[95,100],[105,64],[76,118],[121,104],[49,49],[144,130]];
export const BARBARIAN_TILES=Object.freeze(cityPoints.map(([x,y],i)=>
  Object.freeze({id:"b"+(i+1),kind:"barbarian",level:i+1,x,y})));
export const battleTile=(x,y)=>dungeonTile(x,y)??BARBARIAN_TILES.find(tile=>tile.x===x&&tile.y===y);
export function resourceTile(x,y,city){
  if(!worldCoordinate(x)||!worldCoordinate(y)||battleTile(x,y))return null;
  const home=worldCity(city);
  if(x===home.x&&y===home.y)return null;
  const type=terrainAt(x,y), meta=RESOURCE_TERRAINS[type];
  if(!meta)return null;
  // Mix both coordinates without random state so a visit or refresh sees the same level.
  let hash=Math.imul(x+1,0x1f123bb5)^Math.imul(y+1,0x05491333);
  hash=Math.imul(hash^(hash>>>16),0x45d9f3b);
  const level=1+((hash^(hash>>>16))>>>0)%10;
  return {id:"r"+x+"-"+y,kind:"resource",x,y,type,level,...meta};
}
export const worldDistance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
export function marchQuote(state,troops,origin,target) {
  if(!worldCoordinate(origin?.x)||!worldCoordinate(origin?.y))return null;
  const gather=target?.kind==="resource", city={x:Math.floor(origin.x/CITY_SECTOR_SIZE),y:Math.floor(origin.y/CITY_SECTOR_SIZE)};
  if(gather?!resourceTile(target?.x,target?.y,city)?.resource:!battleTile(target?.x,target?.y))return null;
  const moving=TROOPS.filter(t=>(troops[t.id]??0)>0).map(t=>({troop:t,speed:troopStats(state,t).speed})).sort((a,b)=>a.speed-b.speed);
  if(!moving.length)return null;
  const {troop,speed}=moving[0],distance=worldDistance(origin,target);
  // Distance / slowest troop's effective speed; scale legacy speed units so a nearby 5-tile Warrior trip takes one minute.
  const travelMs=Math.max(gather?30_000:1000,Math.ceil(distance*2400/speed)*1000);
  return {distance,slowest:troop.id,speed,travelMs};
}
export function restoreRoute(raw,level,arrivesAt) {
  const tile=raw&&battleTile(raw.toX,raw.toY);
  if(!tile||tile.level!==level||
    !worldCoordinate(raw.fromX)||!worldCoordinate(raw.fromY)||!Number.isSafeInteger(raw.departedAt)||raw.departedAt<=0||
    !Number.isSafeInteger(raw.travelMs)||raw.travelMs<1000||raw.travelMs>MAX_ROUTE_MS||raw.departedAt+raw.travelMs!==arrivesAt)return null;
  const {fromX,fromY,toX,toY,departedAt,travelMs}=raw;
  return {fromX,fromY,toX,toY,departedAt,travelMs};
}

export function restoreResourceRoute(raw,arrivesAt) {
  if(!raw||!worldCoordinate(raw.fromX)||!worldCoordinate(raw.fromY)||
    raw.fromX%CITY_SECTOR_SIZE!==2||raw.fromY%CITY_SECTOR_SIZE!==2||
    !Number.isSafeInteger(raw.departedAt)||raw.departedAt<=0||
    !Number.isSafeInteger(raw.travelMs)||raw.travelMs<30_000||raw.travelMs>MAX_ROUTE_MS||
    !Number.isSafeInteger(arrivesAt)||raw.departedAt+raw.travelMs!==arrivesAt)return null;
  const city={x:Math.floor(raw.fromX/CITY_SECTOR_SIZE),y:Math.floor(raw.fromY/CITY_SECTOR_SIZE)};
  if(!resourceTile(raw.toX,raw.toY,city)?.resource)return null;
  const {fromX,fromY,toX,toY,departedAt,travelMs}=raw;
  return {fromX,fromY,toX,toY,departedAt,travelMs};
}
