import {trialSlideObstacles} from "./essence-trial-puzzles.js";
import {arcadeStationLayout} from "./arcade-station-layout.js";
// Match solid world props to the rendered footprint, in tile coordinates.
export function objectFootprint(o){
 if(!o||o.type==="sign"||o.type==="park-ride"||o.collected||o.monsterLoot||o.campfireAsh||o.item)return null;
 const type=o.type??"";
 if(/flower|bush|mushroom/.test(type)||["pickup","service","quest-marker","dirt","fire","mine-entrance","collectible-shop","rat-key","cellar-sconce","cellar-clue","deep-plate","deep-lava","deep-void","deep-floor-key","deep-clue-note","deep-clue-wall","deep-fishing","deep-treasure","deep-healing-well"].includes(type)||/cave/.test(type))return null;
 let w,d;
 if(type==="bowling-hall")return null;
 if(type==="park-game"){w=2.44;d=o.gameId==="water-race"?1.70:1.33;}
 else if(type==="bowling-cashier"){w=.73;d=1.60;}
 else if(type==="bowling-bar"){w=6.4;d=.95;}
 else if(type==="bowling-rack"){w=.56;d=1.30;}
 else if(type==="bowling-seat"){w=2.25;d=2.25;}
 else if(type==="arcade-station"){const q=arcadeStationLayout(o.game);w=q.w;d=q.d;}
 else if(type==="range-deposit"){w=.94;d=.68;}
 else if(type==="arcade-prizes"){w=2.32;d=1.1;}
 else if(/counter|city-bank/.test(type)){w=2.12;d=.98;}
 else if(type==="wardrobe"){w=.96;d=.96;}
 else if(type==="knight-academy"){w=3.5;d=2.6;}
 else if(type==="npc"){w=.625;d=.625;}
 else if(type==="mine-cart"||type==="mine-ore-cart"){w=.66;d=.84;}
 else if(type==="mine-lantern"){w=d=.14;}
 else if(type==="mine-support"){return null;}

 else if(/chest/.test(type)){w=.65;d=.62;}
 else if(/barrel/.test(type)){w=d=.55;}
 else if(/crate/.test(type)){w=.55;d=.62;}
 else if(/bench/.test(type)){w=.87;d=.42;}
 else if(/lamp/.test(type)){w=d=.18;}
 else if(/well/.test(type)){w=d=.77;}
 else if(/pillar/.test(type)){w=d=.45;}
 else if(/log-pile/.test(type)){w=d=.68;}
 else if(type==="lodestone"){w=d=.80;}
 else if(type==="mine-decor"||type==="cellar-debris"||type==="deep-supply-barrel"||type==="deep-wood"){w=d=.60;}
 else if(type==="burrow-decor"){if(o.style!==2)return null;w=d=.45;}
 else {w=d=.46;}
 if(Math.abs(o.rotation??0)%2===1)[w,d]=[d,w];
 return {x:o.x+.5,y:o.y+.5+(type==="park-game"?-.14:o.type==="arcade-station"?(arcadeStationLayout(o.game).offsetZ??0):0),w,d};
}
function overlap(b,x,y,r){return Math.abs(x-b.x)<b.w/2+r&&Math.abs(y-b.y)<b.d/2+r;}
function escapes(b,x,y,r,fx,fy){
 if(!Number.isFinite(fx)||!Number.isFinite(fy)||!overlap(b,fx,fy,r))return false;
 const ox=fx-b.x,oy=fy-b.y,dx=x-b.x,dy=y-b.y;
 const ex=b.w/2+r-Math.abs(ox),ey=b.d/2+r-Math.abs(oy);
 return ex<=ey?(ox===0||Math.sign(ox)===Math.sign(dx))&&Math.abs(dx)>Math.abs(ox)+1e-6:(oy===0||Math.sign(oy)===Math.sign(dy))&&Math.abs(dy)>Math.abs(oy)+1e-6;
}
export function objectBlocked(world,x,y,r,fromX,fromY){
 for(const b of trialSlideObstacles(world,x,y))if(overlap(b,x,y,r)&&!escapes(b,x,y,r,fromX,fromY))return true;
 const ruins=world.runeRuinBounds;
 if(ruins&&x>=ruins.startX-r&&x<ruins.endX+r&&y>=ruins.startY-r&&y<ruins.endY+r){
  for(const b of world.runeRuinWalls)if(overlap(b,x,y,r)&&!escapes(b,x,y,r,fromX,fromY))return true;
 }
 for(const o of world.objects??[]){
  if(o.type!=="arcade-station"&&(Math.abs(o.x+.5-x)>2.5+r||Math.abs(o.y+.5-y)>2.5+r))continue;
  const b=objectFootprint(o);
  if(b&&overlap(b,x,y,r)&&!escapes(b,x,y,r,fromX,fromY))return true;
 }
 return false;
}
