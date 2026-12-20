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
export function terrainAt(x,y){
  const valley=Math.sin(y*.13)*12+68;
  if(Math.abs(x-valley)<2)return "water";
  const n=Math.sin(x*.14+y*.05)+Math.cos(y*.18-x*.08)+.3*Math.sin(x*2.8+y*1.9);
  return n>.9?"forest":n<-.92?"mountain":n>.3?"hills":"plains";
}
export const worldCoordinate=n=>Number.isInteger(n)&&n>=0&&n<WORLD_SIZE;
export function worldCity(tile=DEFAULT_CITY) {
  const x=tile.x, y=tile.y;
  const valid=n=>Number.isInteger(n)&&n>=0&&n<32;
  return {x:(valid(x)?x:16)*CITY_SECTOR_SIZE+2,y:(valid(y)?y:16)*CITY_SECTOR_SIZE+2};
}
export const dungeonTile=(x,y)=>DUNGEON_TILES.find(tile=>tile.x===x&&tile.y===y);
const cityPoints=[[76,77],[94,83],[86,67],[58,77],[95,100],[105,64],[76,118],[121,104],[49,49],[144,130]];
export const BARBARIAN_TILES=Object.freeze(cityPoints.map(([x,y],i)=>
  Object.freeze({id:"b"+(i+1),kind:"barbarian",level:i+1,x,y})));
export const battleTile=(x,y)=>dungeonTile(x,y)??BARBARIAN_TILES.find(tile=>tile.x===x&&tile.y===y);
export const worldDistance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
export function marchQuote(state,troops,origin,target) {
  if(!battleTile(target?.x,target?.y)||!worldCoordinate(origin?.x)||!worldCoordinate(origin?.y))return null;
  const moving=TROOPS.filter(t=>(troops[t.id]??0)>0).map(t=>({troop:t,speed:troopStats(state,t).speed})).sort((a,b)=>a.speed-b.speed);
  if(!moving.length)return null;
  const {troop,speed}=moving[0],distance=worldDistance(origin,target);
  // Distance / slowest troop's effective speed; scale legacy speed units so a nearby 5-tile Warrior trip takes one minute.
  const travelMs=Math.max(1000,Math.ceil(distance*2400/speed)*1000);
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
