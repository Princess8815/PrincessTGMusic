// Body footprints and vertical bounds in tile units. Gills and tails are decorative.
export const MELEE_REACH_TILES=1;
export function playerBody(player){return player?.mount?{radius:.37,height:1.7}:{radius:.28,height:1.23};}
export function monsterBody(enemy){
 const appearance=enemy?.dummy?"dummy":enemy?.def?.appearance??"";
 const [radius,height]=({slime:[.41,.63],rat:[.34,.64],mole:[.34,.64],chicken:[.22,.66],cow:[.40,1.19],horse:[.43,1.29],knight:[.34,1.34],dummy:[.27,1.15]})[appearance]??[.40,.72];
 const scale=enemy?.boss?1.7:1;
 return {radius:radius*scale,height:height*scale};
}
export function bodyGap(a,bodyA,b,bodyB,tileSize){
 return Math.hypot(a.x-b.x,a.y-b.y)/tileSize-bodyA.radius-bodyB.radius;
}
// Clip/downward swing segment to the enemy's height, then test its footprint.
// One tile of blade reach starts at the leading edge of the attacker's body.
export function bladeTouches(player,body,base,enemy,target,bottom,tileSize,angle,pitch=0){
 const x=(enemy.x-player.x)/tileSize,y=(enemy.y-player.y)/tileSize,dx=Math.cos(angle),dy=Math.sin(angle);
 const along=x*dx+y*dy,side=x*dy-y*dx;
 if(along<=0&&Math.hypot(x,y)>1e-8)return false;
 const hand=base+(body.height>1.5?.96:.76),slope=body.height>1.5?.52:.54;
 const vertical=Math.sin(pitch)*MELEE_REACH_TILES-Math.cos(pitch)*slope;
 const forward=Math.max(0,Math.min(MELEE_REACH_TILES,Math.cos(pitch)*MELEE_REACH_TILES+Math.sin(pitch)*slope));
 let near=0,far=1;
 if(Math.abs(vertical)<1e-8){if(hand<bottom||hand>bottom+target.height)return false;}
 else{
  const a=(bottom-hand)/vertical,b=(bottom+target.height-hand)/vertical;
  near=Math.max(0,Math.min(a,b));far=Math.min(1,Math.max(a,b));
  if(near>far)return false;
 }
 const q=Math.min(body.radius+far*forward,Math.max(body.radius+near*forward,along));
 return Math.hypot(along-q,side)<=target.radius+1e-8;
}
