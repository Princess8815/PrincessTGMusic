// Continuous mountain profiles in stable global tile coordinates (tile centers).
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
export const MOLE_SUMMIT={x:-17,y:53};
export const MOLE_TRAIL=[[-13,65,12],[-13,62,15],[-18,62,20],[-18,59,23],[-11,59,30],[-11,56,33],[-17,56,39],[-17,53,42]];
const approach=[[-14,68,9],[-14,65,11],[-13,65,12]];
const westLink=[[-38,33,10],[-38,56,22],[-32,56,28]];
const northLink=[[-14,33,10],[-14,45,22],[-13,47,30]];
const crossRoad=[[-44,56,22],[-32,56,28],[-23,56,34],[-17,56,39],[-11,56,33],[-1,56,23],[1,56,21]];
// A short northern branch off the established western summit cross-road.
export const BAT_CAVE_JUNCTION={x:-25,y:56};
export const BAT_CAVE_MOUTH={x:-25,y:52};
export const BAT_CAVE_RETURN={x:-25,y:53};
const batSpur=[[-25,56,33],[-25,54,34],[-25,52,35]];
const northRoad=[[-13,47,30],[-13,50,33],[-15,50,35],[-15,53,39],[-17,53,42]];
// One connected watershed: high spring lake, two cascades, plunge pool,
// meandering outlet and existing coastal water. Heights decrease downstream.
export const RIVER=[[-8,46,35,1.8],[-8,48,35,2.0],[-7,49,35,.85],[-7,50,29,.75],[-7,51,20,.8],[-6,52,19,1.4],[-4,52,19,1.0],[-2,52,17,.85],[-1,52,10,.8],[0,53,4,.9],[2,53,1,1.15],[5,53,0,1.5],[7,53,0,1.6]];
export const WATERFALLS=[{id:"upper-cascade",x:-7,top:49,bottom:51,high:35,low:20},{id:"lower-cascade",x:-1,top:52,bottom:53,high:10,low:4}];
function profile(points,x,z){let best=null;for(let i=1;i<points.length;i++){const [ax,az,ah,aw=1]=points[i-1],[bx,bz,bh,bw=1]=points[i],dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)),distance=Math.hypot(x-ax-t*dx,z-az-t*dz);if(!best||distance<best.distance)best={distance,height:mix(ah,bh,t),width:mix(aw,bw,t),segment:i-1};}return best;}
export function trailProfile(x,z){return profile(MOLE_TRAIL,x,z);}
export function riverProfile(x,z){
 if(x<-17||x>15||z<38||z>62)return null;
 const candidates=[];
 for(let i=1;i<RIVER.length;i++){const [ax,az,ah,aw]=RIVER[i-1],[bx,bz,bh,bw]=RIVER[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),t=clamp(((x-ax)*dx+(z-az)*dz)/(len*len)),distance=Math.hypot(x-ax-t*dx,z-az-t*dz);candidates.push({distance,height:mix(ah,bh,t),width:mix(aw,bw,t),segment:i-1,flowX:dx/len,flowZ:dz/len,speed:Math.min(2.4,.20+Math.abs(bh-ah)*.44/len*.65)});}
 const near=candidates.reduce((a,b)=>a.distance<=b.distance?a:b),blend=.42+Math.min(1.25,near.distance*.35);let total=0,height=0,width=0,flowX=0,flowZ=0,speed=0;
 for(const p of candidates){const q=1-smooth((p.distance-near.distance)/blend);if(!q)continue;total+=q;height+=p.height*q;width+=p.width*q;flowX+=p.flowX*q;flowZ+=p.flowZ*q;speed+=p.speed*q;}
 return {...near,height:height/total,width:width/total,flowX:flowX/total,flowZ:flowZ/total,speed:speed/total};
}
export function waterfallTile(x,z){const r=riverProfile(x,z);if(!r||r.distance>r.width)return null;return {kind:[2,3,7,8].includes(r.segment)?"cascade":"pool",height:r.height};}
export function waterfallProfile(x,z,base){const r=riverProfile(x,z);if(!r)return base;const bank=r.distance-r.width;return mix(r.height-.55,base,smooth((bank+.05)/2.8));}
export function riverBedRaw(x,z,raw){const r=riverProfile(x,z);if(!r)return raw;const bank=r.distance-r.width;return mix(r.height-.65,raw,smooth((bank+.04)/1.65));}
export function waterSurfaceRaw(x,z){const r=riverProfile(x,z);return r&&r.distance<=r.width+.18?r.height:null;}
export function riverContains(x,z){const r=riverProfile(x,z);return !!r&&r.distance<=r.width;}
export function installSummitTerrain(w){
 w.combatTerrain??=new Map();const set=(x,z,t)=>w.combatTerrain.set(x+","+z,t);
 for(let z=33;z<=68;z++)for(let x=-45;x<=1;x++){
  const d=Math.min(...[MOLE_TRAIL,approach,crossRoad,northRoad,westLink,northLink].map(route=>profile(route,x,z).distance));
  if(d<1.45||Math.hypot(x+17,z-53)<2.1)set(x,z,"P");
  else if(d<2.5)set(x,z,"G");
 }
 // Keep the switchback intact and carve a one-tile trail to its north.
 for(let z=BAT_CAVE_MOUTH.y;z<BAT_CAVE_JUNCTION.y;z++)for(let x=BAT_CAVE_MOUTH.x-1;x<=BAT_CAVE_MOUTH.x+1;x++){
  if(w.combatTerrain.get(x+","+z)!=="P")set(x,z,x===BAT_CAVE_MOUTH.x?"P":"G");
 }
 // Keep river out of the summit trail, and join it to the existing sea.
 for(let z=43;z<=56;z++)for(let x=-11;x<=7;x++)if(waterfallTile(x,z))set(x,z,"W");
 set(MOLE_SUMMIT.x,MOLE_SUMMIT.y,"P");set(MOLE_SUMMIT.x,MOLE_SUMMIT.y-1,"^");
}
export function mountainHeight(x,z,base,tile){
 // Do not add a step merely because a tile is classified as a cliff.
 // A continuous height field creates solid ridges rather than spikes.
 let h=base;
 if(x>=-35&&x<=5&&z>=43&&z<=73){
  const ridge=42*Math.exp(-(((x+19)/9)**2+((z-53)/9)**2));
  const edge=Math.min(x+35,5-x,z-43,73-z);h=mix(base,Math.max(base,ridge+8),smooth(edge/5));
  const profiles=[profile(crossRoad,x,z),profile(northRoad,x,z),profile(approach,x,z),trailProfile(x,z)];
  for(const r of profiles){const weight=1-smooth((r.distance-1.04)/2.9);h=mix(h,r.height,weight);}
  const spur=profile(batSpur,x,z);
  if(z<=56.9){
   const join=smooth((56.9-z)/1.5),grade=1-smooth((spur.distance-.70)/2.15);
   h=mix(h,spur.height,join*grade);
  }
  const summit=Math.hypot(x+17,z-53);h=mix(h,42,1-smooth((summit-1.15)/1.6));
 }
 const trail=trailProfile(x,z);if(trail.distance<1.25)h=mix(trail.height,h,smooth((trail.distance-.85)/.40));
 return waterfallProfile(x,z,h);
}
export function flatEstateHeight(x,z,h,bounds){
 if(!bounds)return h;const d=Math.max(bounds.x0-x,x-bounds.x1,z-bounds.z1,0);return mix(4,h,smooth(d/9));
}
export function slimeJiggle(time,phase=0,moving=false,airborne=false){
 const wave=Math.sin(time*(moving?10:4.5)+phase),ripple=Math.sin(time*15+phase)*.035,a=airborne?.14:moving?.15:.065;
 const sy=1+a*wave+ripple+(airborne?.08:0),sx=1-(sy-1)*.48+Math.sin(time*7+phase)*.025;
 return {x:sx,y:sy,z:1-(sy-1)*.48-Math.sin(time*7+phase)*.025};
}

export function authoredRoadWeight(x,z){if(x<-39||x>8||z<39||z>77)return 0;const d=Math.min(trailProfile(x,z).distance,profile(approach,x,z).distance,profile(crossRoad,x,z).distance,profile(northRoad,x,z).distance);return 1-smooth((d-2)/12);}

// One low-gradient highland surface for intersecting roads. The cave sits on
// a broad shelf, rather than a needle-shaped peak disconnected from its approach.
export function summitRoadHeight(x,z,h){const d=Math.max(0,Math.hypot(x-MOLE_SUMMIT.x,z-MOLE_SUMMIT.y)-2);return Math.max(h,28-.82*d);}
