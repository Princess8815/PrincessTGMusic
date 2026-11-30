import { centerOf,canOccupy,terrainAt } from "./world.js";
import { createStats } from "./stats.js";
import {areaAccess} from "./expansion-areas.js";
import { createSkills } from "./skills.js";
export const MOVE_KEYS = new Set(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"]);
export function createPlayer(world) {
  const player={...centerOf(world,world.spawn), elevation:0, radius:11, speed:170, facing:"down", moving:false, walkTime:0, stats:createStats(), combatStyle:"attack", skills:createSkills(world.skillSettings)};player.stats.health=player.stats.maxHealth=player.skills.health.level;return player;
}
export function movePlayer(player,world,keys,dt) {
  const has=(a,b)=>keys.has(a)||keys.has(b);
  let dx=Number(has("d","arrowright"))-Number(has("a","arrowleft"));
  let dy=Number(has("s","arrowdown"))-Number(has("w","arrowup"));
  const height=(x,y)=>world.elevationAt?.(Math.floor(x/world.tileSize),Math.floor(y/world.tileSize))??world.elevation??0;
  player.elevation=height(player.x,player.y);player.moving=false;
  if (!dx&&!dy) return;
  if (Math.abs(dx)>Math.abs(dy)) player.facing=dx>0?"right":"left";
  else player.facing=dy>0?"down":"up";
  const length=Math.hypot(dx,dy);
  const distance=player.speed*terrainAt(world,player.x,player.y).speed*Math.min(dt,.05);
  dx=dx/length*distance; dy=dy/length*distance;
  const oldX=player.x,oldY=player.y;
  const slopeOK=(x,y)=>Math.abs(height(x,y)-height(player.x,player.y))<=1.25||["Path","Wooden bridge","Membership gate"].includes(terrainAt(world,x,y).name);
  // Resolve each axis independently so the character slides along obstacles.
  if (areaAccess(world,player,player.x+dx,player.y,player.radius)&&slopeOK(player.x+dx,player.y)&&canOccupy(world,player.x+dx,player.y,player.radius)) player.x+=dx;
  if (areaAccess(world,player,player.x,player.y+dy,player.radius)&&slopeOK(player.x,player.y+dy)&&canOccupy(world,player.x,player.y+dy,player.radius)) player.y+=dy;
  player.moving=player.x!==oldX||player.y!==oldY;
  player.elevation=height(player.x,player.y);if (player.moving) player.walkTime+=dt;
}
