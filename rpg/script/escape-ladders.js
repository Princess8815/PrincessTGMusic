// Fixed one-way escape ladders. Coordinates are continuous global tiles.
// The climbable face is west of the dry Willowfin riverbank. The landing
// is on the existing road, not the sloping grass immediately at the lip.
export const ESCAPE_LADDERS=[Object.freeze({id:"willowfin-falls-west",x:40.85,z:40.5,topX:39.75,topZ:40.5,landingX:38.5,landingZ:40.5,range:2.65,label:"Climb escape ladder"}),
 // South Willowfin (5,1), west-facing coastal slope. Climb east from
 // the dry grass above the beach to the open ground north of the shops.
 Object.freeze({id:"south-willowfin-coast",x:26.5,z:47.5,topX:29.3,topZ:47.5,landingX:30.5,landingZ:47.5,range:2.25,label:"Climb escape ladder"}),
 // Gilded Grove: connect the west rim to the dry basin floor north of the pond.
 Object.freeze({id:"gilded-grove-mine-ladder",x:79.5,z:1.5,topX:73.75,topZ:1.5,landingX:72.5,landingZ:1.5,bottomX:80.5,bottomZ:1.5,bidirectional:true,mineLadder:true,label:"Climb mine ladder"})];
const blocked=new Set(["W","B","|","!","?","#","H","F","J","b",null,undefined]);
const dryTile=(w,x,z)=>!blocked.has(w.visualTile?.(Math.floor(x),Math.floor(z))??w.tiles?.[Math.floor(z)]?.[Math.floor(x)]);
const dry=(w,x,z)=>dryTile(w,x,z)&&!(w.waterModel?.sample(x,z)?.edge>=0);
function segmentClear(w,ax,az,bx,bz,access,leaveWetEdge=false){
 const t=w.tileSize,len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(len/.08));
 let onDry=false;
 for(let i=0;i<=n;i++){
  const f=i/n,x=ax+(bx-ax)*f,z=az+(bz-az)*f;
  if(!dryTile(w,x,z)||!access(x*t,z*t))return false;
  if(dry(w,x,z))onDry=true;
  else if(!leaveWetEdge||onDry||len*f>.45)return false;
 }
 return onDry;
}
// Measure from the visible rungs, not the open landing or neighboring tiles.
export const MINE_LADDER_REACH=.65;
export function nearMineLadderEnd(l,x,z){
 const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz);
 if(!len)return null;
 const top=(x-l.topX)*dx/len+(z-l.topZ)*dz/len;
 const foot=(x-l.x)*dx/len+(z-l.z)*dz/len;
 if(top>=-.12&&Math.hypot(x-l.topX,z-l.topZ)<=MINE_LADDER_REACH)return "top";
 if(foot<=.18&&Math.hypot(x-l.x,z-l.z)<=MINE_LADDER_REACH)return "foot";
 return null;
}
export const isMineLadderPortal=p=>!!(p?.devShaft||p?.devShaftExit||p?.devPitLadder);
// The surface shaft has a timber collar and collision box. The player
// can reach it from the rim without having to stand in the opening.
export const mineLadderPortalReach=portal=>portal.devShaft ? .86 : MINE_LADDER_REACH;
export function nearMineLadderPortal(w,p,portal){
 return Math.hypot(p.x/w.tileSize-portal.x-.5,p.y/w.tileSize-portal.y-.5)<=mineLadderPortalReach(portal);
}
export function ladderDescending(w,p,l){
 if(!l.bidirectional)return false;
 const x=p.x/w.tileSize,z=p.y/w.tileSize;
 if(l.mineLadder)return nearMineLadderEnd(l,x,z)==="top";
 const dx=l.landingX-l.topX,dz=l.landingZ-l.topZ;
 const u=Math.max(0,Math.min(1,((x-l.topX)*dx+(z-l.topZ)*dz)/(dx*dx+dz*dz)));
 return Math.hypot(x-l.topX-dx*u,z-l.topZ-dz*u)<=.8;
}
export function ladderNear(w,p,access=()=>true){
 if(w.id!=="outside"||p.mount||(p.jumpActive&&!(p.terrainHazard&&p.jumpVelocity<=0)))return null;
 const x=p.x/w.tileSize,z=p.y/w.tileSize;
 for(const l of w.escapeLadders??ESCAPE_LADDERS){
  if(l.mineLadder){
   const end=nearMineLadderEnd(l,x,z);
   if(end==="top"&&segmentClear(w,x,z,l.topX,l.topZ,access)||end==="foot"&&segmentClear(w,x,z,l.x,l.z,access,true))return l;
   continue;
  }
  if(ladderDescending(w,p,l)&&segmentClear(w,x,z,l.topX,l.topZ,access))return l;
  // Only the low side of the face can activate it, including both reported
  // trap tiles and the narrow shoreline between them. No remote climb.
  const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz);
  const uphill=((x-l.x)*dx+(z-l.z)*dz)/len;
  if(uphill>.18||Math.hypot(x-l.x,z-l.z)>l.range)continue;
  if(segmentClear(w,x,z,l.x,l.z,access,true))return l;
 }
 return null;
}
export function ladderDestination(w,p,l,occupy,access,height,grade){
 if(ladderNear(w,p,access)!==l)return null;
 const down=ladderDescending(w,p,l),lx=down?l.bottomX:l.landingX,lz=down?l.bottomZ:l.landingZ;
 const t=w.tileSize,x=lx*t,y=lz*t;
 if(!dry(w,lx,lz)||!occupy(x,y)||!access(x,y)||grade(lx,lz)>.65)return null;
 if(down&&!segmentClear(w,l.x,l.z,lx,lz,access))return null;
 if(!segmentClear(w,l.x,l.z,l.topX,l.topZ,access)||!segmentClear(w,l.topX,l.topZ,l.landingX,l.landingZ,access))return null;
 // Require a genuine onward route on dry, permitted ground.
 if(![[ -.5,0],[.5,0],[0,-.5],[0,.5]].some(([dx,dz])=>dry(w,lx+dx,lz+dz)&&occupy(x+dx*t,y+dz*t)&&access(x+dx*t,y+dz*t)&&grade(lx+dx,lz+dz)<=.65&&Math.abs(height(lx+dx,lz+dz)-height(lx,lz))<=.36))return null;
 return {x,y};
}
export function escapeLadderProfile(l,height){
 const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,nx=-uz,nz=ux;
 const surface=(t)=>Math.max(...[-.34,0,.34].map(s=>height(l.x+dx*t+nx*s,l.z+dz*t+nz*s)));
 const crest=surface(1)+.16;
 // Follow the cliff locally instead of spanning an entire concave slope
 // with a single upper envelope. Short straight rails retain clearance
 // without creating a long elevated staircase over the grass.
 const samples=Array.from({length:121},(_,i)=>({t:i/120,y:surface(i/120)+.16}));
 const knots=[samples[0]];
 let start=0;
 while(start<120){
  let last=start+1;
  for(let end=start+2;end<=120;end++){
   if((end-start)*len/120>.60)break;
   const a=samples[start],b=samples[end];
   let valid=true;
   for(let i=start+1;i<end;i++){
    const y=a.y+(b.y-a.y)*(i-start)/(end-start);
    if(y<samples[i].y-.035||y>samples[i].y+.075){valid=false;break;}
   }
   if(!valid)break;
   last=end;
  }
  knots.push(samples[last]);start=last;
 }
 const point=t=>{
  t=Math.max(0,Math.min(1,t));
  const i=Math.max(1,knots.findIndex(k=>k.t>=t)),a=knots[i-1],b=knots[i];
  return {x:l.x+dx*t,z:l.z+dz*t,y:a.y+(b.y-a.y)*(t-a.t)/(b.t-a.t)};
 };
 return {dx,dz,len,nx,nz,foot:knots[0].y,top:crest,rise:crest-knots[0].y,point,knots};
}
export function drawEscapeLadder(add,l,height){
 const {dx,dz,len,nx,nz,foot,top,rise,point,knots}=escapeLadderProfile(l,height);
 const yaw=Math.atan2(dx,dz);
 const wood=0x755337,step=0xa98655,metal=0x535752;
 const b=point(1);
 {
  // A ladder fixed to the cliff, not a staircase above the rim.
  for(let i=1;i<knots.length;i++){
   const a=point(knots[i-1].t),b=point(knots[i].t),vx=b.x-a.x,vy=b.y-a.y,vz=b.z-a.z,L=Math.hypot(vx,vy,vz);
   for(const s of [-1,1])add("box",wood,(a.x+b.x)/2+nx*s*.31,(a.y+b.y)/2,(a.z+b.z)/2+nz*s*.31,.11,.13,L+.025,Math.asin(vx/L),0,Math.atan2(-vy,vz));
   const count=Math.max(1,Math.ceil(L/.25)),pitch=-Math.atan2(vy,Math.hypot(vx,vz));
   for(let j=0;j<count;j++){const t=knots[i-1].t+(knots[i].t-knots[i-1].t)*j/count,q=point(t);add("box",step,q.x,q.y+.025,q.z,.72,.085,.13,0,0,pitch,yaw);}
  }
  add("box",step,b.x,b.y+.025,b.z,.72,.085,.13,yaw);
  for(const s of [-1,1]){
   for(const t of [...new Set([0,...knots.map(k=>k.t),1])]){
    const q=point(t),x=q.x+nx*s*.31,z=q.z+nz*s*.31,g=height(x,z)-.03,h=q.y-g;
    if(h>.04)add("box",metal,x,g+h/2,z,.085,h,.085);
   }
   add("box",wood,b.x+nx*s*.31,top+.16,b.z+nz*s*.31,.11,.32,.11);
  }
 }
}
// Fit the climbing portion to the actual cliff rather than trusting historical
// endpoints. Search along the original uphill direction and stop on the first
// usable crest. Flat approach and landing ground are NOT part of the ladder.
export function fitCliffLadder(l,height,clear,grade){
 const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz);
 if(len<.01)return null;
 const ux=dx/len,uz=dz/len,nx=-uz,nz=ux,memberClear=(x,z)=>clear(x,z)&&clear(x+nx*.34,z+nz*.34)&&clear(x-nx*.34,z-nz*.34);
 const point=t=>({x:l.x+ux*t,z:l.z+uz*t});
 const samples=[];
 // The terrain may have moved its lip beyond the old top coordinate.
 for(let t=-.5;t<=len+3.5;t+=.125){
  const p=point(t);samples.push({...p,t,y:height(p.x,p.z),safe:memberClear(p.x,p.z),grade:grade(p.x,p.z)});
 }
 let best=null;
 for(let i=1;i<samples.length-2;i++){
  const a=samples[i];
  if(!a.safe||a.grade>.75||a.t<-.5||a.t>len+.75)continue;
  // Only consider a foot immediately before the steep portion.
  if(!samples.slice(i+1,i+7).some(p=>p.safe&&p.grade>.9))continue;
  for(let j=i+2;j<samples.length-6;j++){
   const b=samples[j],run=b.t-a.t,rise=b.y-a.y;
   if(!b.safe||run>6)break;
   if(rise<1.2||rise/run<.85||b.grade>.65)continue;
   const landing=point(b.t+.75);
   if(!memberClear(landing.x,landing.z)||grade(landing.x,landing.z)>.65||Math.abs(height(landing.x,landing.z)-b.y)>.35)continue;
   const route=samples.slice(i,j+7);
   if(route.some(p=>!p.safe)||!route.slice(0,j-i+1).some(p=>p.grade>.9))continue;
   // Never end on an intermediate shelf immediately before another cliff.
   if(route.slice(j-i).some(p=>p.grade>.8||Math.abs(p.y-b.y)>.40))continue;
   // Prefer the steepest compact flight with a genuine upper landing.
   const score=run+Math.abs(b.t-len)*.12-rise*.18;
   if(!best||score<best.score)best={a,b,landing,score};
  }
 }
 if(!best)return null;
 const {a,b,landing}=best;
 const fitted={...l,x:a.x,z:a.z,topX:b.x,topZ:b.z,landingX:landing.x,landingZ:landing.z};
 // The climb interaction is anchored to the visible foot, not the stale
 // authored coordinate. Keep the original limited activation radius.
 if(l.bidirectional){const bottom=point(a.t-.375);if(!memberClear(bottom.x,bottom.z)||grade(bottom.x,bottom.z)>.65)return null;fitted.bottomX=bottom.x;fitted.bottomZ=bottom.z;}
 return fitted;
}
// Assess the known problem pockets on final terrain. Only generate a new
// escape ladder if a dry walking flood search cannot reach higher ground.
export function planEscapeLadders(w,height,seeds){
 const result=[],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 const grade=(x,z)=>Math.hypot((height(x+.15,z)-height(x-.15,z))/.3,(height(x,z+.15)-height(x,z-.15))/.3);
 const terrain=(x,z)=>w.streamGroundTile?.(Math.floor(x),Math.floor(z))??w.visualTile?.(Math.floor(x),Math.floor(z));
 const clear=(x,z,member)=>{
  if(blocked.has(terrain(x,z))||w.waterModel?.sample(x,z)?.edge>=-.05)return false;
  if(Boolean(w.areaAt?.(Math.floor(x),Math.floor(z))?.memberOnly)!==member)return false;
  if(w.buildings?.some(b=>x>=b.x-.35&&x<=b.x+(b.width??1)+.35&&z>=b.y-.35&&z<=b.y+(b.height??1)+.35))return false;
  if(w.farmTerrain?.has(Math.floor(x)+","+Math.floor(z))||w.combatTerrain?.has(Math.floor(x)+","+Math.floor(z)))return false;
  return true;
 };
 // Fit every authored ladder to the final ground, including edited terrain.
 for(const l of ESCAPE_LADDERS){
  const member=Boolean(w.areaAt?.(Math.floor(l.x),Math.floor(l.z))?.memberOnly);
  const fitted=fitCliffLadder(l,height,(x,z)=>clear(x,z,member),grade);
  if(fitted)result.push(fitted);
 }
 for(const [sx,sz] of seeds){
  if(result.some(l=>Math.hypot(l.x-sx,l.z-sz)<7))continue;
  const member=Boolean(w.areaAt?.(Math.floor(sx),Math.floor(sz))?.memberOnly);
  const points=[];
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
   const x=sx+i,z=sz+j;
   if(clear(x,z,member)&&grade(x,z)<.5)points.push({x,z,y:height(x,z)});
  }
  points.sort((a,b)=>a.y-b.y);
  if(!points.length)continue;
  const origin=points[0],queue=[origin],seen=new Set([origin.x+","+origin.z]);let escaped=false;
  for(let i=0;i<queue.length;i++){
   const p=queue[i];
   if(p.y>=origin.y+2.1||Math.hypot(p.x-origin.x,p.z-origin.z)>=7){escaped=true;break;}
   for(const [dx,dz] of dirs){
    const x=p.x+dx*.5,z=p.z+dz*.5,k=x+","+z;
    if(seen.has(k)||!clear(x,z,member)||!clear((x+p.x)/2,(z+p.z)/2,member))continue;
    const y=height(x,z);
    if(Math.abs(y-p.y)>.31||grade((x+p.x)/2,(z+p.z)/2)>.85)continue;
    seen.add(k);queue.push({x,z,y});
   }
  }
  if(escaped)continue;
  let best=null;
  for(const p of queue){
   if(grade(p.x,p.z)>.5)continue;
   for(const [dx,dz] of dirs)for(let d=1;d<=6;d+=.5){
    const x=p.x+dx*d,z=p.z+dz*d;
    if(!clear(x,z,member))break;
    const landingX=x+dx*.75,landingZ=z+dz*.75;
    if(!clear(landingX,landingZ,member)||grade(x,z)>.55||grade(landingX,landingZ)>.55||height(x,z)-p.y<1.6||Math.abs(height(x,z)-height(landingX,landingZ))>.45)continue;
    let valid=true,steep=false;
    for(let k=0;k<=d;k+=.125){
     const a=p.x+dx*k,b=p.z+dz*k;
     if(!clear(a,b,member)||!clear(a-dz*.38,b+dx*.38,member)||!clear(a+dz*.38,b-dx*.38,member)){valid=false;break;}
     if(grade(a,b)>.85)steep=true;
    }
    if(!valid||!steep)continue;
    if(!best||d<best.d)best={d,p,x,z,landingX,landingZ};
   }
  }
  if(best){const candidate={id:"terrain-escape-"+sx+"-"+sz,x:best.p.x,z:best.p.z,topX:best.x,topZ:best.z,landingX:best.landingX,landingZ:best.landingZ,range:1.1,label:"Climb escape ladder"};const fitted=fitCliffLadder(candidate,height,(x,z)=>clear(x,z,member),grade);if(fitted)result.push(fitted);}

 }
 return result;
}
