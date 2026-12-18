import {nearbyWater} from "./geography.js";

export const WILLOWFIN_CORALIE_STAGES=new Set([
 "villageIntro","introductions","villageDone","smithIntro","mine","oreReturn","smelt","barReturn","smith","daggerReturn","equip","slimeIntro","slime","bronzeReward",
 "oldFin","oldFinDone","fishIntro","fish","fishDone","logsIntro","logs","tinderbox","fire","cookIntro","cook","cookDone","ranged","rangeLog",
 "shaftsIntro","shafts","arrowsIntro","arrows","rangedEquipment","rangedEquip","arcadeIntro","arcade","arcadeDone","arcadeCheckpoint","magicIntro","magicPractice","magicReturn","magicComplete"
]);
const directions=[{x:1,y:0,facing:"right"},{x:-1,y:0,facing:"left"},{x:0,y:-1,facing:"up"},{x:0,y:1,facing:"down"}];
const key=p=>p.x+","+p.y;
const isInside=(w,r,x,y)=>!!r&&x>=(r.startX??0)&&x<(r.endX??w.width)&&y>=r.startY&&y<r.endY;
export function insideWillowfinVillage(w,x,y){
 return isInside(w,w.regions?.find(r=>r.id==="village"),x+.5,y+.5);
}
export function coralieTileClear(w,npc,x,y,occupy,fromX=x,fromY=y){
 const t=w.tileSize,old=npc.collected;npc.collected=true;
 try{return occupy(w,(x+.5)*t,(y+.5)*t,t*.22,{fromX:(fromX+.5)*t,fromY:(fromY+.5)*t,terrainSlopes:false});}
 finally{npc.collected=old;}
}
export function coralieRiverSpots(w,npc,occupy){
 const fin=w.objects?.find(o=>o.id==="old-fin"),village=w.regions?.find(r=>r.id==="village");
 if(!fin||!village)return [];
 const bx=Math.round(fin.homeX??fin.x),by=Math.round(fin.homeY??fin.y),t=w.tileSize,spots=[];
 for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
  const dist=Math.hypot(dx,dy),x=bx+dx,y=by+dy;
  if(dist<1.65||dist>5||!insideWillowfinVillage(w,x,y)||!coralieTileClear(w,npc,x,y,occupy))continue;
  const shore=directions.find(({facing})=>nearbyWater(w,{x:(x+.5)*t,y:(y+.5)*t,facing}));
  spots.push({x,y,facing:shore?.facing??"down",waterfront:!!shore,rank:Math.abs(dist-2.5)+(shore?0:10)});
 }
 return spots.sort((a,b)=>a.rank-b.rank);
}
export function coralieVillageHome(w,npc,occupy){
 const river=coralieRiverSpots(w,npc,occupy)[0];
 if(river)return river;
 const village=w.regions?.find(r=>r.id==="village");
 if(!village)return null;
 const x=Math.floor(((village.startX??0)+(village.endX??w.width))/2),y=Math.floor((village.startY+village.endY)/2);
 for(let r=0;r<=8;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
  const tx=x+dx,ty=y+dy;
  if(insideWillowfinVillage(w,tx,ty)&&!w.farmPlots?.[tx+","+ty]&&!(w.portals??[]).some(p=>Math.hypot(p.x-tx,p.y-ty)<1.5)&&coralieTileClear(w,npc,tx,ty,occupy))return {x:tx,y:ty,facing:"down"};
 }
 return null;
}
export function puddletonVillageSpot(w,npc,anchor,occupy,companion){
 if(!anchor||!insideWillowfinVillage(w,anchor.x,anchor.y))return null;
 const bx=Math.round(anchor.x),by=Math.round(anchor.y);
 for(const [dx,dy] of [[2,-1],[-2,-1],[1,2],[-1,2],[2,1],[-2,1],[0,-2],[0,2],[3,0],[-3,0],[0,-3],[0,3]]){
  const x=bx+dx,y=by+dy;
  if(insideWillowfinVillage(w,x,y)&&!w.farmPlots?.[x+","+y]&&!(w.portals??[]).some(p=>Math.hypot(p.x-x,p.y-y)<1.5)&&
     (!companion||Math.hypot(companion.x-x,companion.y-y)>1)&&coralieTileClear(w,npc,x,y,occupy))return {x,y};
 }
 return null;
}
export function coralieVillageRoute(w,npc,goals,occupy,villageOnly=false){
 if(!goals.length)return [];
 const areas=(w.regions??[]).filter(r=>r.id==="village"||!villageOnly&&(r.id==="farm"||r.id==="south"));
 const inside=(x,y)=>areas.some(r=>isInside(w,r,x+.5,y+.5));
 const start={x:Math.round(npc.x),y:Math.round(npc.y)},startKey=key(start);
 const parents=new Map([[startKey,null]]),distance=new Map([[startKey,0]]),wanted=new Set(goals.map(key)),queue=[];
 const estimate=(x,y)=>Math.min(...goals.map(p=>Math.abs(p.x-x)+Math.abs(p.y-y)));
 const push=(p,g)=>{
  const h=estimate(p.x,p.y),entry={p,g,priority:g+h+h*.001};let i=queue.length;queue.push(entry);
  while(i>0){const up=(i-1)>>1;if(queue[up].priority<=entry.priority)break;queue[i]=queue[up];i=up;}queue[i]=entry;
 };
 const pop=()=>{
  const first=queue[0],entry=queue.pop();if(!queue.length)return first;
  let i=0;while(i*2+1<queue.length){
   let j=i*2+1;if(j+1<queue.length&&queue[j+1].priority<queue[j].priority)j++;
   if(queue[j].priority>=entry.priority)break;queue[i]=queue[j];i=j;
  }queue[i]=entry;return first;
 };
 push(start,0);
 const pass=(x,y,fromX,fromY)=>inside(x,y)&&coralieTileClear(w,npc,x,y,occupy,fromX,fromY);
 let goal=null;
 for(let i=0;queue.length&&i<2200;i++){
  const {p:q,g}=pop(),k=key(q);if(g!==distance.get(k))continue;
  if(wanted.has(k)){goal=q;break;}
  for(const d of directions){
   const next={x:q.x+d.x,y:q.y+d.y},nk=key(next);
   if((distance.get(nk)??Infinity)<=g+1||!pass(next.x,next.y,q.x,q.y)||!pass(q.x+d.x*.5,q.y+d.y*.5,q.x,q.y))continue;
   distance.set(nk,g+1);parents.set(nk,q);push(next,g+1);
  }
 }
 if(!goal)return [];
 const route=[];for(let q=goal;q&&key(q)!==startKey;q=parents.get(key(q)))route.unshift(q);
 if(Math.hypot(npc.x-start.x,npc.y-start.y)>.04)route.unshift(start);
 return route;
}
