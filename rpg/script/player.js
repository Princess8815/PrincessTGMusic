import {groundHeight,slopeAt} from "./landscape-3d.js";
import {slopeMotion,uphillAllowed} from "./slope-physics.js";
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
  const t=world.tileSize,outdoor=world.id==="outside"&&!!world.elevationAt,ground=(x,y)=>groundHeight(world,x,y),height=(x,y)=>world.elevationAt?.(Math.floor(x/t),Math.floor(y/t))??world.elevation??0;
  player.elevation=height(player.x,player.y);player.moving=false;player.sliding=false;
  const length=Math.hypot(dx,dy);if(length){dx/=length;dy/=length;if(Math.abs(dx)>Math.abs(dy))player.facing=dx>0?"right":"left";else player.facing=dy>0?"down":"up";}
  const motion=outdoor?slopeMotion(slopeAt(ground,player.x/t,player.y/t),dx,dy):{dx,dy,sliding:false};player.sliding=motion.sliding;
  const distance=player.speed*(player.mount?(player.mount.speed??165)/100:1)*Math.max(motion.sliding?.65:0,terrainAt(world,player.x,player.y).speed)*Math.min(dt,.05);
  dx=motion.dx*distance;dy=motion.dy*distance;
  const oldX=player.x,oldY=player.y;
  const allowed=(x,y)=>areaAccess(world,player,x,y,player.radius)&&canOccupy(world,x,y,player.radius)&&(!outdoor||uphillAllowed(ground,player.x,player.y,x,y,t));
  // Prefer the complete downhill vector, then slide along solid obstacles.
  if((dx||dy)&&allowed(player.x+dx,player.y+dy)){player.x+=dx;player.y+=dy;}else{if(dx&&allowed(player.x+dx,player.y))player.x+=dx;if(dy&&allowed(player.x,player.y+dy))player.y+=dy;}
  player.moving=player.x!==oldX||player.y!==oldY;player.elevation=height(player.x,player.y);if(player.moving)player.walkTime+=dt;
}
