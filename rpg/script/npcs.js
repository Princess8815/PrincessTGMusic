// Local ambient activity. NPC home positions are authoritative world-layout data;
// roaming is temporary and never changes their service identity or published location.
export function resetNpcHomes(scene){
 for(const n of scene.objects??[])if(n.type==="npc"){n.homeX??=n.x;n.homeY??=n.y;n.x=n.homeX;n.y=n.homeY;n.npcMoving=false;n.npcActivity="idle";delete n.npcHeading;delete n.npcTarget;delete n.npcRoute;delete n.npcWait;}
}
const npcFacing=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?dx>0?"right":"left":dy>0?"down":"up";
export function faceNpcMotion(npc,dx,dy,moving,idleFacing=npc.facing){
 npc.npcMoving=moving;
 npc.facing=moving?npcFacing(dx,dy):idleFacing;
 npc.npcHeading=moving?Math.atan2(dx,dy):null;
}
export function walkScriptedNpc(npc,x,y,dt,speed,idleFacing){
 const dx=x-npc.x,dy=y-npc.y,distance=Math.hypot(dx,dy),step=Math.min(distance,Math.max(0,dt)*speed);
 if(step>0){npc.x+=dx*step/distance;npc.y+=dy*step/distance;}
 faceNpcMotion(npc,dx,dy,step>0&&distance-step>.015,idleFacing);
 return distance-step;
}
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
function chooseTarget(scene,n,player,clear){
 const t=scene.tileSize,hx=n.homeX,hy=n.homeY,limit=n.role||n.service?3:5;
 // Prefer authored routes when they are reachable, otherwise take short local walks.
 const candidates=[...(n.wander??[]),...Array.from({length:12},()=>({x:Math.round(n.x)+(Math.floor(Math.random()*7)-3),y:Math.round(n.y)+(Math.floor(Math.random()*7)-3)})),{x:hx,y:hy}];
 const sx=Math.round(n.x),sy=Math.round(n.y),key=(x,y)=>x+","+y,queue=[{x:sx,y:sy}],seen=new Map([[key(sx,sy),null]]);
 for(let i=0;i<queue.length&&queue.length<180;i++){const q=queue[i];for(const [dx,dy] of dirs){const x=q.x+dx,y=q.y+dy,k=key(x,y);if(seen.has(k)||Math.hypot(x-hx,y-hy)>limit||!clear(x,y))continue;seen.set(k,q);queue.push({x,y});}}
 for(const dest of candidates){const x=Math.round(dest.x),y=Math.round(dest.y),k=key(x,y);if(!seen.has(k)||!seen.get(k)||Math.hypot(x-n.x,y-n.y)<.6)continue;
  const route=[];let q={x,y};while(q){route.push(q);q=seen.get(key(q.x,q.y));}route.reverse();return route;
 }
 return [];
}
export function updateNpcs(scene,player,dt,canOccupy){
 const t=scene.tileSize;
 for(const npc of scene.objects??[]){
  if(npc.type!=="npc"||npc.collected||npc.npcMotion==="scripted")continue;
  npc.homeX??=npc.x;npc.homeY??=npc.y;
  if(Math.hypot(player.x/t-npc.x-.5,player.y/t-npc.y-.5)>24){npc.npcMoving=false;continue;}
  const clear=(x,y)=>{const px=(x+.5)*t,py=(y+.5)*t;if(Math.hypot(player.x-px,player.y-py)<t*.9)return false;const before=npc.collected;npc.collected=true;try{return canOccupy(scene,px,py,t*.25,{terrainSlopes:true,fromX:(npc.x+.5)*t,fromY:(npc.y+.5)*t});}finally{npc.collected=before;}};
  if(Math.hypot(player.x/t-npc.x-.5,player.y/t-npc.y-.5)<1.45){npc.npcMoving=false;npc.npcActivity="idle";continue;}
  npc.npcWait=(npc.npcWait??2)-dt;
  if(npc.npcWait>0){npc.npcMoving=false;continue;}
  if(!npc.npcRoute?.length){npc.npcRoute=chooseTarget(scene,npc,player,clear);if(!npc.npcRoute.length){npc.npcWait=2+Math.random()*3;npc.npcActivity="working";continue;}}
  const target=npc.npcRoute[0],dx=target.x-npc.x,dy=target.y-npc.y,dist=Math.hypot(dx,dy);
  if(dist<.025){npc.x=target.x;npc.y=target.y;npc.npcRoute.shift();if(!npc.npcRoute.length){npc.npcWait=2+Math.random()*5;npc.npcActivity=Math.random()<.55?"working":"idle";npc.npcMoving=false;}continue;}
  const step=Math.min(dist,Math.max(0,dt)*.75),x=npc.x+dx/dist*step,y=npc.y+dy/dist*step;
  if(!clear(x,y)){npc.npcRoute=[];npc.npcWait=1+Math.random()*2;npc.npcMoving=false;continue;}
  npc.x=x;npc.y=y;faceNpcMotion(npc,dx,dy,step>0);npc.npcActivity="walking";
 }
}
