import {villageBridgeTile} from "./willowfin-crossing.js";
import {onFishingDock} from "./fishing-dock.js";
// Bridge deck is a separate walking surface, never a raised riverbed.
const cache=new WeakMap(),mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t));
const tile=(w,x,z)=>w.streamGroundTile?.(x,z)??w.visualTile?.(x,z)??w.tiles?.[z]?.[x];
const nativeTile=(w,x,z)=>w.bridgeNativeTile?.(x,z)??w.tiles?.[z]?.[x]??tile(w,x,z);
const dry=t=>["P","G","L","@","~","%","^"].includes(t);
const MAX_APPROACH=7;
function stateFor(w){let s=cache.get(w);if(!s||s.tiles!==w.tiles||s.elevation!==w.elevationAt||s.water!==w.waterModel||s.terrainRevision!==w.terrainRevision){s={tiles:w.tiles,elevation:w.elevationAt,water:w.waterModel,terrainRevision:w.terrainRevision,plans:new Map(),approaches:new Map(),near:new Map()};cache.set(w,s);}return s;}
function plan(w,x,z,raw){
 const state=stateFor(w);
 const key=x+","+z;if(state.plans.has(key))return state.plans.get(key);
 if(state.plans.size>40000)state.plans.clear();
 if(tile(w,x,z)!=="B"||onFishingDock(w,x+.5,z+.5)){state.plans.set(key,null);return null;}
 const span=(axis)=>{let a=axis?z:x,b=a;const t=n=>axis?tile(w,x,n):tile(w,n,z);
  for(let i=0;i<128&&t(a-1)==="B";i++)a--;
  for(let i=0;i<128&&t(b+1)==="B";i++)b++;
  const native=n=>axis?nativeTile(w,x,n):nativeTile(w,n,z),path=Number(native(a-1)==="P")+Number(native(b+1)==="P"),banks=Number(dry(t(a-1)))+Number(dry(t(b+1)));
  return {axis,a,b,score:path*100+banks*10+(b-a)};
 };
 const a=span(0),b=span(1),q=villageBridgeTile(x,z)?a:a.score>=b.score?a:b;
 // Average the bank elevations across the adjoining deck lanes to avoid
 // individual planks forming a sawtooth across a two-tile-wide bridge.
 const across=q.axis?x:z,first=q.a,last=q.b+1;
 let low=0,high=0,n=0;
 const lane=k=>{const at=u=>q.axis?tile(w,k,u):tile(w,u,k);return at(q.a)==="B"&&at(q.b)==="B";};
 let left=across,right=across;for(let i=0;i<16&&lane(left-1);i++)left--;for(let i=0;i<16&&lane(right+1);i++)right++;
 for(let k=left;k<=right;k++){
  const h=(u)=>q.axis?raw(k+.5,u):raw(u,k+.5);
  low+=h(first-.5);high+=h(last+.5);n++;
 }
 if(!n)return null;
 low/=n;high/=n;
 // Deck is never buried inside the ground or the water surface.
 let clearance=-Infinity;for(let k=left;k<=right;k++)for(let v=k+.125;v<k+1;v+=.25)for(let u=first+.125;u<last;u+=.25){const s=w.waterModel?.sample(q.axis?v:u,q.axis?u:v);if(s?.edge>=0)clearance=Math.max(clearance,s.height+.22);}
 low=Math.max(low,clearance);high=Math.max(high,clearance);
 const result={axis:q.axis,first,last,low,high,across};
 state.plans.set(key,result);return result;
}
function deck(q,u){return mix(q.low,q.high,clamp((u-q.first)/(q.last-q.first)));}
// The headwater banks are carved from a continuous water contour, which
// extends beyond the integer bridge tiles. Carry the timber deck onto
// the intact road rather than filling the channel with soil.
function headwaterApproach(w,q,raw,side,ground=raw){
 const state=stateFor(w),key=[q.axis,q.first,q.last,q.across,side].join(",");
 if(state.approaches.has(key))return state.approaches.get(key);
 const edge=side<0?q.first:q.last,inner=deck(q,edge);
 const at=u=>q.axis?tile(w,q.across,u):tile(w,u,q.across);
 const point=(u,v)=>q.axis?[v,u]:[u,v];
 let result=null;
 // The approach follows the bridge axis, regardless of road paint.
 // Stop before another structure or water tile; accept only dry endpoints.
 for(let length=.25;length<=MAX_APPROACH;length+=.25){
  const end=edge+side*length;
  if(!dry(at(Math.floor(end))))break;
  const v=q.across+.5,outer=ground(...point(end,v));
  const dryEnd=[.08,.5,.92].every(f=>{const s=w.waterModel?.sample(...point(end,q.across+f));return !(s?.edge>=0);});
  if(!dryEnd)continue;
  result={edge,end,length,outer,inner,side};
  if(length>=1.5&&[.08,.5,.92].every(f=>Math.abs(ground(...point(end,q.across+f))-inner)/length<=.45))break;
 }
 if(state.approaches.size>40000)state.approaches.clear();
 state.approaches.set(key,result);return result;
}
const approachHeight=(a,u,outer=a.outer)=>mix(a.inner,outer,clamp(Math.abs(u-a.edge)/a.length));
const rampHeight=(a,q,u,v,ground)=>approachHeight(a,u,ground(q.axis?v:a.end,q.axis?a.end:v));
function approachAt(w,x,z,ground,raw){
 const tx=Math.floor(x),tz=Math.floor(z),state=stateFor(w),key=tx+","+tz;
 if(!dry(tile(w,tx,tz))||onFishingDock(w,x,z))return null;
 let candidates=state.near.get(key);
 if(!candidates){
  candidates=[];
  for(const axis of [0,1])for(const side of [-1,1])for(let d=1;d<=MAX_APPROACH+1;d++){
   const bx=tx-(axis?0:side*d),bz=tz-(axis?side*d:0);
   const t=tile(w,bx,bz);if(t!=="B"){if(!dry(t))break;continue;}
   const q=plan(w,bx,bz,raw);if(!q||q.axis!==axis)break;
   const a=headwaterApproach(w,q,raw,side,ground);
   if(a)candidates.push({a,q});break;
  }
  if(state.near.size>=60000)state.near.clear();state.near.set(key,candidates);
 }
 for(const {a,q} of candidates){
  const u=q.axis?z:x;
  if(Math.abs(u-a.edge)>a.length+1e-7||(u-a.edge)*a.side<0)continue;
  return Math.max(ground(x,z),rampHeight(a,q,u,q.axis?x:z,ground));
 }
 return null;
}
export function headwaterBridgeApproach(w,x,z,ground,raw){
 return w.id==="outside"?approachAt(w,x,z,ground,raw):null;
}
export function bridgeSurface(w,x,z,ground,raw,bankOnly=false){
 if(w.id!=="outside"||bankOnly)return ground(x,z);
 const tx=Math.floor(x),tz=Math.floor(z),q=plan(w,tx,tz,raw);
 if(q)return deck(q,q.axis?z:x);
 return approachAt(w,x,z,ground,raw)??ground(x,z);
}
export function bridgeTileModel(add,w,x,z,raw,ground){
 const q=plan(w,x,z,raw);if(!q)return;
 const along=q.axis?z:x,across=q.axis?x:z,step=.25,slope=(q.high-q.low)/(q.last-q.first);
 const at=(c,u,v,h,s,t,d,tilt=false)=>add("box",c,q.axis?v:u,h,q.axis?u:v,q.axis?d:s,t,q.axis?s:d,0,tilt&&!q.axis?Math.atan(slope):0,tilt&&q.axis?-Math.atan(slope):0);
 for(let i=0;i<4;i++){const u=along+(i+.5)*step,h=deck(q,u);at(i%2?0xb78b52:0xc59b64,u,across+.5,h-.045,Math.hypot(step,slope*step)+.008,.09,1.005,true);}
 // Under-deck longitudinal beams; side rails only at the water-facing edges.
 for(const s of [-1,1]){
  const v=across+.5+s*.40;
  at(0x755337,along+.5,v,deck(q,along+.5)-.14,1.015,.12,.13,true);
  const side=q.axis?tile(w,x+s,z):tile(w,x,z+s);
  if(side==="B")continue;
  const rail=across+.5+s*.46;
  at(0x775439,along+.5,rail,deck(q,along+.5)+.43,1.02,.075,.075,true);
  for(const u of [along+.05,along+.95])at(0x76543b,u,rail,deck(q,u)+.22,.09,.53,.09);
 }
 // Add continuous timber approaches to the dry road on each side.
 // The far end overlaps the intact bank and is flush with its elevation.
 for(const side of [-1,1]){
  if(along!==(side<0?q.first:q.last-1))continue;
  const a=headwaterApproach(w,q,raw,side,ground);if(!a)continue;
  const n=Math.ceil(a.length/.20),step=a.length/n,angle=Math.atan2((a.outer-a.inner)*side,a.length);
  const draw=(color,u,v,y,l,h,d,tilt=false)=>add("box",color,q.axis?v:u,y,q.axis?u:v,q.axis?d:l,h,q.axis?l:d,0,tilt&&!q.axis?angle:0,tilt&&q.axis?-angle:0);
  for(let i=0;i<n;i++){
   const u=a.edge+side*(i+.5)*step;
   // Narrow strips meet the actual bank across the entire bridge width.
   for(let j=0;j<4;j++){
    const v=across+(j+.5)/4,h0=rampHeight(a,q,u-step/2,v,ground),h1=rampHeight(a,q,u+step/2,v,ground),s=(h1-h0)/step;
    const cross=(rampHeight(a,q,u,v+.125,ground)-rampHeight(a,q,u,v-.125,ground))/.25;
    add("box",i%2?0xb78b52:0xc59b64,q.axis?v:u,(h0+h1)/2-.045,q.axis?u:v,q.axis?.253:Math.hypot(step,h1-h0)+.012,.09,q.axis?Math.hypot(step,h1-h0)+.012:.253,0,Math.atan(q.axis?cross:s),-Math.atan(q.axis?s:cross));
   }
  }
  const mid=(a.edge+a.end)/2;
  for(const s of [-1,1]){
   const v=across+.5+s*.40;
   draw(0x755337,mid,v,approachHeight(a,mid)-.14,a.length+.02,.12,.13,true);
   for(const t of [.35,.85]){
    const u=a.edge+side*a.length*t,top=approachHeight(a,u)-.15,bottom=ground(q.axis?v:u,q.axis?u:v)-.04;
    if(top-bottom>.10){draw(0x77766e,u,v,bottom+.07,.23,.14,.23);draw(0x65503e,u,v,(top+bottom)/2,.16,top-bottom,.16);}
   }
   const neighbor=q.axis?tile(w,x+s,z):tile(w,x,z+s);if(neighbor==="B")continue;
   const rail=across+.5+s*.46;
   draw(0x775439,mid,rail,approachHeight(a,mid)+.43,a.length+.02,.075,.075,true);
   for(const t of [.02,.55,.98]){
    const u=a.edge+side*a.length*t;
    draw(0x76543b,u,rail,approachHeight(a,u)+.22,.09,.53,.09);
   }
  }
 }
 // Piers on every second span, reaching down to the actual channel floor.
 if((along-q.first)%2===0)for(const s of [-1,1]){
  const u=along+.5,v=across+.5+s*.35,h=deck(q,u)-.17,bottom=ground(q.axis?v:u,q.axis?u:v)-.04;
  if(h-bottom>.15)at(0x65503e,u,v,(bottom+h)/2,.17,h-bottom,.17);
 }
}
