// Local terrain recovery; never an unrestricted teleport.
export const RECOVERY_DELAY=1.25,RECOVERY_COOLDOWN=5,RECOVERY_RADIUS=5;
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function recoverySearch(origin,{tileSize:t,occupy,grade,height,barrier,gradient=null,prior=null,bankRescue=false,leaveBarrier=null,stable=null}){
 const step=t/4,limit=RECOVERY_RADIUS*t;
 // The same sample may be visited from several adjacent nodes. Cache
 // collision and terrain queries for this search, not across world changes.
 const memo=fn=>{const m=new Map();return (x,y)=>{const k=x.toFixed(5)+","+y.toFixed(5);if(!m.has(k))m.set(k,fn(x,y));return m.get(k);};};
 occupy=memo(occupy);grade=memo(grade);height=memo(height);barrier=memo(barrier);
 if(gradient)gradient=memo(gradient);if(leaveBarrier)leaveBarrier=memo(leaveBarrier);if(stable)stable=memo(stable);
 const safe=q=>occupy(q.x,q.y)&&!barrier(q.x,q.y)&&grade(q.x,q.y)<.65&&(!stable||stable(q.x,q.y));
 const edge=(a,b)=>{
  if(!occupy(b.x,b.y)||barrier(b.x,b.y))return false;
  const length=dist(a,b),run=length/t;if(!run)return true;
  const ux=(b.x-a.x)/length,uy=(b.y-a.y)/length;
  let h=height(a.x,a.y);
  for(let i=1;i<=4;i++){
   const f=i/4,x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
   if(!occupy(x,y)||barrier(x,y))return false;
   if(gradient){
    const g=gradient(x-(b.x-a.x)/4,y-(b.y-a.y)/4),rise=g.dx*ux+g.dz*uy;
    // Walking routes cannot assume a sliding player follows arbitrary waypoints.
    if(g.grade>=1){if(bankRescue||-rise/g.grade<.98)return false;}
    else if(rise>.72)return false;
   }
   const next=height(x,y);if((next-h)/(run/4)>.78)return false;h=next;
  }
  return true;
 };
 const escape=start=>{
  if(!occupy(start.x,start.y)||barrier(start.x,start.y))return null;
  const queue=[{...start,i:0,j:0,parent:null}],seen=new Set(["0,0"]);
  for(let k=0;k<queue.length;k++){
   const a=queue[k],distance=dist(a,start);
   // A tiny flat ledge is not safe. Reach stable ground with actual room
   // to continue walking. Keep the long downhill corridor exception only
   // for ordinary terrain, not the authored riverbank traps.
   if((distance>=t*1.25&&safe(a))||(!bankRescue&&distance>=t*4.5)){
    const path=[];for(let n=a;n.parent;n=n.parent)path.push({x:n.x,y:n.y});return path.reverse();
   }
   for(const [di,dj] of dirs){
    const i=a.i+di,j=a.j+dj,key=i+","+j;if(seen.has(key)||Math.hypot(i,j)>20)continue;
    const q={x:start.x+i*step,y:start.y+j*step,i,j,parent:a};
    if(!edge(a,q))continue;seen.add(key);queue.push(q);
   }
  }
  return null;
 };
 const route=escape(origin);if(route)return {status:"walkable",route};
 const clearLine=q=>{const n=Math.max(1,Math.ceil(dist(q,origin)/(t/8)));for(let i=0;i<=n;i++){const f=i/n;if(barrier(origin.x+(q.x-origin.x)*f,origin.y+(q.y-origin.y)*f))return false;}return true;};
 if(prior&&dist(prior,origin)<=limit&&safe(prior)&&clearLine(prior)&&escape(prior))return {status:"recovered",point:prior};
 // An older save may have no checkpoint. Only a local downhill rescue, never through a gate/water/wall.
 const candidates=[];for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){const d=Math.hypot(i,j);if(d&&d<=20)candidates.push({x:origin.x+i*step,y:origin.y+j*step,d});}
 candidates.sort((a,b)=>a.d-b.d);const startHeight=height(origin.x,origin.y);
 let attempts=0;
 if(!bankRescue)for(const q of candidates){if(!safe(q)||height(q.x,q.y)>startHeight+.08||!clearLine(q))continue;if(++attempts>12)break;if(!escape(q))continue;return {status:"recovered",point:{x:q.x,y:q.y}};}
 // A genuinely trapped riverbank player may need to go UP to escape.
 // Search the connected dry side of the river, never straight through water.
 // This is only enabled at authored reservoir banks, after ordinary walking
 // and the normal downhill/previous-position recovery have failed.
 if(bankRescue){
  let checks=0;
  const queue=[{...origin,i:0,j:0,wet:barrier(origin.x,origin.y)}],seen=new Set(["0,0"]);
  const startHeight=height(origin.x,origin.y);
  for(let k=0;k<queue.length;k++){
   const a=queue[k];
   if(k&&safe(a)&&checks<12&&++checks&&escape(a))return {status:"recovered",point:{x:a.x,y:a.y}};
   for(const [di,dj] of dirs){
    const i=a.i+di,j=a.j+dj,key=i+","+j;if(seen.has(key)||Math.hypot(i,j)>20)continue;
    const q={x:origin.x+i*step,y:origin.y+j*step,i,j,wet:a.wet};
    if(height(q.x,q.y)>startHeight+4.5)continue;
    let clear=true;
    for(let n=1;n<=4;n++){
     const x=a.x+(q.x-a.x)*n/4,y=a.y+(q.y-a.y)*n/4;
     if(q.wet&&leaveBarrier&&!leaveBarrier(x,y)){
      if(!barrier(x,y)&&occupy(x,y))q.wet=false;
     }else if(barrier(x,y)||!occupy(x,y)){clear=false;break;}
    }
    if(!clear)continue;
    // Initial overlap is allowed only to step out of the original wet edge.
    if(q.wet&&dist(q,origin)>t*.5)continue;
    seen.add(key);queue.push(q);
   }
  }
 }
 return {status:"none"};
}
export function recoveryTick(p,dt,attempting,invalid,moved){if(p.jumpActive||p.mount){p.trappedTime=0;return false;}p.trappedTime=invalid||attempting&&!moved?(p.trappedTime??0)+dt:0;return p.trappedTime>=RECOVERY_DELAY;}
