import {villageBridgeTile} from "./willowfin-crossing.js";
// Bridge deck is a separate walking surface, never a raised riverbed.
const cache=new WeakMap(),mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t));
const tile=(w,x,z)=>w.streamGroundTile?.(x,z)??w.visualTile?.(x,z)??w.tiles?.[z]?.[x];
function plan(w,x,z,raw){
 let state=cache.get(w);if(!state||state.tiles!==w.tiles||state.elevation!==w.elevationAt){state={tiles:w.tiles,elevation:w.elevationAt,plans:new Map()};cache.set(w,state);}
 const key=x+","+z;if(state.plans.has(key))return state.plans.get(key);
 if(state.plans.size>40000)state.plans.clear();
 if(tile(w,x,z)!=="B"){state.plans.set(key,null);return null;}
 const span=(axis)=>{let a=axis?z:x,b=a;const t=n=>axis?tile(w,x,n):tile(w,n,z);
  for(let i=0;i<128&&t(a-1)==="B";i++)a--;
  for(let i=0;i<128&&t(b+1)==="B";i++)b++;
  const path=t(a-1)==="P"?1:0,other=t(b+1)==="P"?1:0;
  return {axis,a,b,score:(path+other)*100+(b-a)};
 };
 const a=span(0),b=span(1),q=a.score>=b.score?a:b;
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
 let clearance=-Infinity;for(let u=first+.125;u<last;u+=.25){const s=w.waterModel?.sample(q.axis?across+.5:u,q.axis?u:across+.5);if(s?.edge>=0)clearance=Math.max(clearance,s.height+.55);}
 low=Math.max(low,clearance);high=Math.max(high,clearance);
 const result={axis:q.axis,first,last,low,high,across};
 state.plans.set(key,result);return result;
}
function deck(q,u){return mix(q.low,q.high,clamp((u-q.first)/(q.last-q.first)));}
// The headwater banks are carved from a continuous water contour, which
// extends beyond the integer bridge tiles. Carry the timber deck onto
// the intact road rather than filling the channel with soil.
function headwaterApproach(w,q,raw,side,ground=raw){
 const edge=side<0?q.first:q.last,road=side<0?edge-1:edge;
 const at=u=>q.axis?tile(w,q.across,u):tile(w,u,q.across);
 if(at(road)!=="P")return null;
 const inner=deck(q,edge);
 let result=null;
 for(let length=.85;length<=3.85;length+=.25){
  const end=edge+side*length;
  if(at(Math.floor(end))!=="P")break;
  const outer=q.axis?ground(q.across+.5,end):ground(end,q.across+.5);
  result={edge,end,length,outer,inner,side};
  if(length>=1.5&&Math.abs(outer-inner)/length<=.50)break;
 }
 return result;
}
const approachHeight=(a,u)=>mix(a.inner,a.outer,clamp(Math.abs(u-a.edge)/a.length));
export function headwaterBridgeApproach(w,x,z,ground,raw){
 if(w.id!=="outside")return null;
 const tx=Math.floor(x),tz=Math.floor(z);
 if(tile(w,tx,tz)!=="P")return null;
 for(const axis of [0,1])for(const side of [-1,1])for(let d=1;d<=4;d++){
  const q=plan(w,tx-(axis?0:side*d),tz-(axis?side*d:0),raw);if(!q||q.axis!==axis)continue;
  const a=headwaterApproach(w,q,raw,side,ground),u=axis?z:x;
  if(!a||Math.abs(u-a.edge)>a.length||(u-a.edge)*side<0)continue;
  return Math.max(ground(x,z),approachHeight(a,u));
 }
 return null;
}
export function bridgeSurface(w,x,z,ground,raw,bankOnly=false){
 if(w.id!=="outside")return ground(x,z);
 // Never extend the raised road approach into the carved river channel.
 if(bankOnly&&w.waterModel?.sample(x,z)?.forcedChannel&&x>43&&x<46)return ground(x,z);
 const tx=Math.floor(x),tz=Math.floor(z),q=plan(w,tx,tz,raw);
 if(q)return bankOnly?ground(x,z):deck(q,q.axis?z:x);
 const h=ground(x,z);
 // Only extend onto the actual dry approach, never onto neighboring water.
 if(!["P","G","L","@"].includes(tile(w,tx,tz)))return h;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const q=plan(w,tx+dx,tz+dz,raw);if(!q||q.axis!==Number(dz!==0))continue;
  const u=q.axis?z:x,edge=dx+dz>0?q.first:q.last,dist=Math.abs(u-edge);
  if(dist>.65)continue;
  const t=clamp(1-dist/.65);return mix(h,deck(q,edge),t*t*(3-2*t));
 }
 return h;
}
export function bridgeTileModel(add,w,x,z,raw,ground){
 const q=plan(w,x,z,raw);if(!q)return;
 const along=q.axis?z:x,across=q.axis?x:z,step=.25,slope=(q.high-q.low)/(q.last-q.first);
 const at=(c,u,v,h,s,t,d,tilt=false)=>add("box",c,q.axis?v:u,h,q.axis?u:v,q.axis?d:s,t,q.axis?s:d,0,tilt&&!q.axis?Math.atan(slope):0,tilt&&q.axis?-Math.atan(slope):0);
 for(let i=0;i<4;i++){const u=along+(i+.5)*step,h=deck(q,u);at(i%2?0xb78b52:0xc59b64,u,across+.5,h-.045,step+.008,.09,1.005,true);}
 // Under-deck longitudinal beams; side rails only at the water-facing edges.
 for(const s of [-1,1]){
  const v=across+.5+s*.40;
  at(0x755337,along+.5,v,deck(q,along+.5)-.14,1.015,.12,.13,true);
  const side=q.axis?tile(w,x+s,z):tile(w,x,z+s);
  if(side==="B"||side==="P")continue;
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
   const u=a.edge+side*(i+.5)*step,y=approachHeight(a,u);
   draw(i%2?0xb78b52:0xc59b64,u,across+.5,y-.045,step+.012,.09,1.005,true);
  }
  const mid=(a.edge+a.end)/2;
  for(const s of [-1,1]){
   const v=across+.5+s*.40;
   draw(0x755337,mid,v,approachHeight(a,mid)-.14,a.length+.02,.12,.13,true);
   for(const t of [.35,.85]){
    const u=a.edge+side*a.length*t,top=approachHeight(a,u)-.15,bottom=ground(q.axis?v:u,q.axis?u:v)-.04;
    if(top-bottom>.10){draw(0x77766e,u,v,bottom+.07,.23,.14,.23);draw(0x65503e,u,v,(top+bottom)/2,.16,top-bottom,.16);}
   }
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
