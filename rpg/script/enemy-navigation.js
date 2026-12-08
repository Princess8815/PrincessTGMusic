// Bounded patrol and pursuit navigation in pixel coordinates. No persistent fields.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const dungeonDetection=(scene,boss,base)=>scene.dungeon?Math.max(base,boss?360:260):base;
export const patrolRadius=(scene,e)=>scene.tileSize*(e.boss?3:scene.dungeon?5:4);
export const withinHome=(e,x,y,r)=>Math.hypot(x-e.homeX,y-e.homeY)<=r;
const key=(x,y)=>x+","+y;
export function enemyWalkable(scene,x,y,canOccupy,r=10){
 const t=scene.tileSize;
 if(scene.deepVoid){for(const dx of [-r,r])for(const dy of [-r,r])if(scene.deepVoid.has(key(Math.floor((x+dx)/t),Math.floor((y+dy)/t))))return false;}
 return canOccupy(scene,x,y,r);
}
export function clearEnemyPath(scene,a,b,canOccupy,r=10){
 const d=dist(a,b),n=Math.max(1,Math.ceil(d/Math.min(12,scene.tileSize/3)));
 for(let i=1;i<=n;i++){const q=i/n;if(!enemyWalkable(scene,a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q,canOccupy,r))return false;}return true;
}
// Search only a local bounded area; avoid walls, holes, resources and closed boss gates.
export function enemyRoute(scene,e,target,canOccupy,radius,limit=650){
 const t=scene.tileSize,ox=Math.floor(e.x/t),oy=Math.floor(e.y/t),gx=Math.floor(target.x/t),gy=Math.floor(target.y/t);
 const start={x:ox,y:oy,parent:null},queue=[start],seen=new Set([key(ox,oy)]);let found=null;
 for(let i=0;i<queue.length&&i<limit;i++){const p=queue[i];if(p.x===gx&&p.y===gy){found=p;break;}
  const options=[[1,0],[-1,0],[0,1],[0,-1]].sort((a,b)=>Math.abs(p.x+a[0]-gx)+Math.abs(p.y+a[1]-gy)-Math.abs(p.x+b[0]-gx)-Math.abs(p.y+b[1]-gy));
  for(const [dx,dy] of options){const x=p.x+dx,y=p.y+dy,k=key(x,y),pos={x:(x+.5)*t,y:(y+.5)*t};if(seen.has(k)||!withinHome(e,pos.x,pos.y,radius+t*.5))continue;seen.add(k);
   const from=p===start?e:{x:(p.x+.5)*t,y:(p.y+.5)*t};
   if(!enemyWalkable(scene,pos.x,pos.y,canOccupy)||!clearEnemyPath(scene,from,pos,canOccupy))continue;
   queue.push({x,y,parent:p});}
 }
 if(!found)return null;const route=[];for(let p=found;p?.parent;p=p.parent)route.unshift({x:(p.x+.5)*t,y:(p.y+.5)*t});return route;
}
export function navigateEnemy(scene,e,target,step,canOccupy,now,radius,stop=0){
 if(step<=0)return false;const d=dist(e,target);if(d<=stop)return true;
 const move=p=>{const dx=p.x-e.x,dy=p.y-e.y,len=Math.hypot(dx,dy);if(len<.01)return true;const n=Math.min(step,len),x=e.x+dx/len*n,y=e.y+dy/len*n;if(!withinHome(e,x,y,radius+scene.tileSize*.5)&&dist(e,{x:e.homeX,y:e.homeY})<=radius+scene.tileSize*.5)return false;if(!enemyWalkable(scene,x,y,canOccupy))return false;e.facingAngle=Math.atan2(dy,dx);e.x=x;e.y=y;return true;};
 const direct={x:e.x+(target.x-e.x)*Math.max(0,d-stop)/d,y:e.y+(target.y-e.y)*Math.max(0,d-stop)/d};
 if(clearEnemyPath(scene,e,direct,canOccupy)){e.nav=null;return move(direct);}
 const nav=e.nav,stale=!nav||dist(nav.target,target)>scene.tileSize*.6||!nav.route.length;
 if(stale&&now>=(e.navRetry??0)){e.navRetry=now+550;e.nav={target:{x:target.x,y:target.y},route:enemyRoute(scene,e,target,canOccupy,radius)??[]};}
 const route=e.nav?.route;if(!route?.length)return false;
 while(route.length&&dist(e,route[0])<Math.max(2,step))route.shift();
 if(!route.length)return false;
 if(!move(route[0])){e.nav=null;return false;}return true;
}
export function patrolEnemy(scene,e,dt,canOccupy,now,random=Math.random){
 if(e.dummy||e.hp<=0)return;
 const radius=patrolRadius(scene,e),speed=Math.max(20,e.def.speed*.60),home={x:e.homeX,y:e.homeY};
 if(!withinHome(e,e.x,e.y,radius)){e.patrolTarget=home;e.patrolAt=0;}
 if(e.patrolTarget&&dist(e,e.patrolTarget)<5){e.patrolTarget=null;e.patrolAt=now+700+random()*1800;}
 if(!e.patrolTarget&&now>=(e.patrolAt??0)){
  for(let i=0;i<10;i++){const a=random()*Math.PI*2,r=scene.tileSize*(.8+random()*(radius/scene.tileSize-.8)),p={x:e.homeX+Math.cos(a)*r,y:e.homeY+Math.sin(a)*r};
   if(enemyWalkable(scene,p.x,p.y,canOccupy)&&clearEnemyPath(scene,e,p,canOccupy)){e.patrolTarget=p;e.nav=null;break;}}
  e.patrolAt=now+1000+random()*1300;
 }
 if(e.patrolTarget){if(!navigateEnemy(scene,e,e.patrolTarget,dt*speed,canOccupy,now,radius)){e.patrolTarget=null;e.patrolAt=now+400;}}
}
export function detectEnemy(scene,e,p,canOccupy,now,leash){
 const range=e.def.aggroRange;if(dist(e,p)>range||!withinHome(e,p.x,p.y,leash))return false;
 if(clearEnemyPath(scene,e,p,canOccupy,1))return true;
 if(!scene.dungeon||now<(e.detectAt??0))return false;e.detectAt=now+750;
 const route=enemyRoute(scene,e,p,canOccupy,leash,400);return !!route&&route.length*scene.tileSize<=range*1.65;
}
