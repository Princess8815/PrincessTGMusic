// A modest extra reach without extending combat or auto-loot range.
export const EXTRA_REACH=10;
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
export function forwardDot(p,x,y){const d=directions[p.facing],dx=x-p.x,dy=y-p.y,len=Math.hypot(dx,dy);return !d||!len?1:(dx*d[0]+dy*d[1])/len;}
export function reachableResource(world,p,lookup){const d=directions[p.facing];if(!d)return null;const t=world.tileSize,reach=(p.radius??11)+12;const original=[Math.floor((p.x+d[0]*reach)/t),Math.floor((p.y+d[1]*reach)/t)],direct=lookup(...original);if(direct)return direct;
 // Only look farther along the same facing ray, never past an intervening obstacle.
 const x=Math.floor((p.x+d[0]*(reach+EXTRA_REACH))/t),y=Math.floor((p.y+d[1]*(reach+EXTRA_REACH))/t);
 if(x===original[0]&&y===original[1])return null;
 const tile=world.visualTile?.(...original)??world.tiles?.[original[1]]?.[original[0]];
 if(tile!==undefined&&!["G","L","P",".","D","B","@","~","%",":","=","?"].includes(tile))return null;
 return lookup(x,y)??null;
}
export function interactionScore(p,x,y,base=64,extra=EXTRA_REACH){const dist=Math.hypot(x-p.x,y-p.y),dot=forwardDot(p,x,y);if(dist>=base+extra||dist>=base&&dot<.55)return Infinity;return dist+(1-dot)*4;}

// A cabinet can be reached from any exposed edge. Prefer a direct facing ray over a nearby side.
export function cabinetInteractionScore(p,box,tileSize,range=64){
 const yaw=p.fishingFacingYaw,dir=Number.isFinite(yaw)?[Math.sin(yaw),-Math.cos(yaw)]:directions[p.facing];
 const x=box.x*tileSize,y=box.y*tileSize,hx=box.w*tileSize/2,hy=box.d*tileSize/2;
 const px=p.x,py=p.y,nx=Math.max(x-hx,Math.min(x+hx,px)),ny=Math.max(y-hy,Math.min(y+hy,py)),dx=nx-px,dy=ny-py,d=Math.hypot(dx,dy),reach=range+EXTRA_REACH;
 if(d>reach)return Infinity;
 if(!dir)return d;
 // Require the nearest cabinet edge (or center when inside) to be ahead, never behind.
 const dot=d>1e-6?(dx*dir[0]+dy*dir[1])/d:1;
 if(dot<.15)return Infinity;
 let enter=0,exit=reach,hit=true;
 for(const [pos,v,lo,hi] of [[px,dir[0],x-hx,x+hx],[py,dir[1],y-hy,y+hy]]){
  if(Math.abs(v)<1e-8){if(pos<lo||pos>hi)hit=false;continue;}
  const a=(lo-pos)/v,b=(hi-pos)/v;enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
 }
 if(hit&&exit>=enter&&exit>=0)return enter;
 // Forgiving corner interaction, but exact ray hits win over all grazing candidates.
 return reach+1+d+(1-dot)*tileSize;
}

export function nearestTalkTarget(world,player,eligible=()=>true){
 let best=null,score=Infinity;const t=world.tileSize;
 for(const o of world.objects){
  if(o.collected||o.type!=="npc")continue;
  const x=(o.x+.5)*t,y=(o.y+.5)*t;if(forwardDot(player,x,y)<.40)continue;
  const s=interactionScore(player,x,y);if(s>=score||!eligible(o))continue;if(s<score){score=s;best=o;}
 }
 return best;
}
