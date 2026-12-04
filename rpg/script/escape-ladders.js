// Fixed one-way escape ladders. Coordinates are continuous global tiles.
// The climbable face is west of the dry Willowfin riverbank. The landing
// is on the existing road, not the sloping grass immediately at the lip.
export const ESCAPE_LADDERS=[Object.freeze({id:"willowfin-falls-west",x:40.85,z:40.5,topX:39.75,topZ:40.5,landingX:38.5,landingZ:40.5,range:2.65,label:"Climb escape ladder"}),
 // South Willowfin (5,1), west-facing coastal slope. Climb east from
 // the dry grass above the beach to the open ground north of the shops.
 Object.freeze({id:"south-willowfin-coast",x:26.5,z:47.5,topX:29.3,topZ:47.5,landingX:30.5,landingZ:47.5,range:2.25,label:"Climb escape ladder"}),
 // Gilded Grove: connect the west rim to the dry basin floor north of the pond.
 Object.freeze({id:"gilded-grove-mine-ladder",x:79.5,z:1.5,topX:73.75,topZ:1.5,landingX:72.5,landingZ:1.5,bottomX:80.5,bottomZ:1.5,range:1.55,bidirectional:true,label:"Climb mine ladder"})];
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
export function ladderDescending(w,p,l){
 if(!l.bidirectional)return false;
 const x=p.x/w.tileSize,z=p.y/w.tileSize,dx=l.landingX-l.topX,dz=l.landingZ-l.topZ;
 const u=Math.max(0,Math.min(1,((x-l.topX)*dx+(z-l.topZ)*dz)/(dx*dx+dz*dz)));
 return Math.hypot(x-l.topX-dx*u,z-l.topZ-dz*u)<=.8;
}
export function ladderNear(w,p,access=()=>true){
 if(w.id!=="outside"||p.mount||(p.jumpActive&&!(p.terrainHazard&&p.jumpVelocity<=0)))return null;
 const x=p.x/w.tileSize,z=p.y/w.tileSize;
 for(const l of ESCAPE_LADDERS){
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
 const foot=surface(0)+.13,crest=surface(1)+.16;
 if(l.bidirectional){
  // Keep both endpoints on land. A minimal upper envelope over the cliff
  // gives a few joined rail sections, without extrapolating a tall tower.
  const knots=[];
  for(let i=0;i<=120;i++){
   const t=i/120,y=surface(t)+.16;
   while(knots.length>=2){
    const a=knots.at(-2),b=knots.at(-1);
    if((b.y-a.y)/(b.t-a.t)>(y-b.y)/(t-b.t)+1e-8)break;
    knots.pop();
   }
   knots.push({t,y});
  }
  const point=t=>{
   const i=Math.max(1,knots.findIndex(k=>k.t>=t)),a=knots[i-1],b=knots[i];
   return {x:l.x+dx*t,z:l.z+dz*t,y:a.y+(b.y-a.y)*(t-a.t)/(b.t-a.t)};
  };
  return {dx,dz,len,nx,nz,foot:knots[0].y,top:crest,rise:crest-knots[0].y,point,knots};
 }
 // Single straight flight, with enough clearance across BOTH rails to avoid
 // buried rungs. Only lift the upper end as needed; the foot remains anchored.
 let top=crest;
 for(let i=1;i<=40;i++){const t=i/40;top=Math.max(top,(surface(t)+.105-foot*(1-t))/t);}
 const rise=top-foot,point=t=>({x:l.x+dx*t,z:l.z+dz*t,y:foot+rise*t});
 return {dx,dz,len,nx,nz,foot,top,rise,point};
}
export function drawEscapeLadder(add,l,height){
 const {dx,dz,len,nx,nz,foot,top,rise,point,knots}=escapeLadderProfile(l,height);
 const yaw=Math.atan2(dx,dz),ry=Math.atan2(dx,Math.hypot(dz,rise)),rx=Math.atan2(-rise,dz);
 const wood=0x755337,step=0xa98655,metal=0x535752;
 const a=point(0),b=point(1),length=Math.hypot(len,rise),count=Math.max(4,Math.ceil(length/.25));
 if(l.bidirectional){
  // A ladder fixed to the cliff, not a staircase above the rim.
  for(let i=1;i<knots.length;i++){
   const a=point(knots[i-1].t),b=point(knots[i].t),vx=b.x-a.x,vy=b.y-a.y,vz=b.z-a.z,L=Math.hypot(vx,vy,vz);
   for(const s of [-1,1])add("box",wood,(a.x+b.x)/2+nx*s*.31,(a.y+b.y)/2,(a.z+b.z)/2+nz*s*.31,.11,.13,L+.025,Math.asin(vx/L),0,Math.atan2(-vy,vz));
   const count=Math.max(1,Math.ceil(L/.25));
   for(let j=0;j<count;j++){const t=knots[i-1].t+(knots[i].t-knots[i-1].t)*j/count,q=point(t);add("box",step,q.x,q.y+.025,q.z,.72,.085,.13,yaw);}
  }
  add("box",step,b.x,b.y+.025,b.z,.72,.085,.13,yaw);
  for(const s of [-1,1]){
   for(const t of [.04,.22,.40,.60,.80,.98]){
    const q=point(t),x=q.x+nx*s*.31,z=q.z+nz*s*.31,g=height(x,z)-.03,h=q.y-g;
    if(h>.04)add("box",metal,x,g+h/2,z,.085,h,.085);
   }
   add("box",wood,b.x+nx*s*.31,top+.16,b.z+nz*s*.31,.11,.32,.11);
  }
  return; // Both ends meet existing ground. No upper steps or raised deck.
 }
 for(const s of [-1,1]){
  add("box",wood,(a.x+b.x)/2+nx*s*.31,(a.y+b.y)/2,(a.z+b.z)/2+nz*s*.31,.11,.13,length+.10,ry,0,rx);
  // Steel mounting brackets extend from the rail into the cliff, not into air.
  for(const t of [.05,.30,.55,.80,.96]){
   const q=point(t),x=q.x+nx*s*.31,z=q.z+nz*s*.31,g=height(x,z)-.045,h=q.y-g;
   if(h>.04)add("box",metal,x,g+h/2,z,.085,h,.085);
   add("box",metal,x,q.y+.015,z,.15,.055,.17,yaw);
  }
 }
 for(let i=0;i<=count;i++){const q=point(i/count);add("box",step,q.x,q.y+.035,q.z,.72,.085,.13,yaw);}
 // Footing and a small upper landing with posts anchored to the existing road.
 add("box",wood,l.x,foot-.075,l.z,.87,.15,.36,yaw);
 const deckFraction=l.bidirectional?.13:.22,deckX=l.topX+(l.landingX-l.topX)*deckFraction,deckZ=l.topZ+(l.landingZ-l.topZ)*deckFraction;
 const deckY=top+.015;
 add("box",wood,deckX,deckY-.07,deckZ,.86,.14,.52,yaw);
 for(const s of [-1,1]){
  const x=deckX+nx*s*.38,z=deckZ+nz*s*.38,g=height(x,z)-.06;
  if(deckY>g)add("box",wood,x,(g+deckY)/2,z,.13,deckY-g,.13);
  add("box",wood,l.topX+nx*s*.31,top+.32,l.topZ+nz*s*.31,.11,.67,.11);
 }
 const endFraction=l.bidirectional?.96:.58,endX=l.topX+(l.landingX-l.topX)*endFraction,endZ=l.topZ+(l.landingZ-l.topZ)*endFraction;
 const road=height(endX,endZ)+.055;
 const steps=Math.max(1,Math.ceil(Math.max(0,deckY-road)/.18));
 for(let i=1;i<=steps;i++){
  const t=i/steps,x=deckX+(endX-deckX)*t,z=deckZ+(endZ-deckZ)*t,y=deckY+(road-deckY)*t,g=height(x,z)-.025;
  if(y>g)add("box",step,x,(y+g)/2,z,.78,y-g,l.bidirectional?Math.max(.22,Math.hypot(endX-deckX,endZ-deckZ)/steps+.025):.22,yaw);
 }
}
