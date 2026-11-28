// Workers move smoothly between a few safe tiles near their stations.
export function updateNpcs(scene,player,dt,canOccupy){
 for(const npc of scene.objects){
  if(npc.type!=="npc"||!npc.wander?.length)continue;
  const t=scene.tileSize;let target=npc.wander[((npc.routeIndex??0)+1)%npc.wander.length];
  npc.wait=(npc.wait??2)-dt;if(npc.wait>0)continue;
  const dx=target.x-npc.x,dy=target.y-npc.y,dist=Math.hypot(dx,dy),step=Math.min(dist,dt*.65);
  if(dist<.001){npc.routeIndex=((npc.routeIndex??0)+1)%npc.wander.length;npc.wait=2+Math.random()*3;continue;}
  const x=npc.x+dx/dist*step,y=npc.y+dy/dist*step; npc.collected=true;
  const clear=canOccupy(scene,(x+.5)*t,(y+.5)*t,11)&&Math.hypot(player.x-(x+.5)*t,player.y-(y+.5)*t)>32;npc.collected=false;
  if(clear){npc.x=x;npc.y=y;npc.facing=Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up";}
 }
}
