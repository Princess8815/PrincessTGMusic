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
