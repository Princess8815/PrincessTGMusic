// Shared geometry for the Willowfin Central concourse, its public ramps and collision.
export const CENTRAL_HALL=Object.freeze({west:2.82,east:8.64,half:7.70,door:1.17,platformDoor:-6.53});
export const CENTRAL_TRACKS=Object.freeze([0,-3.5,-7,-10.5]);
export const CENTRAL_RAMPS=Object.freeze(CENTRAL_TRACKS.map(u=>u+2.35));
export const CENTRAL_BRIDGE=Object.freeze({start:-5.85,landing:6.00,end:8.18,rise:4.18,width:1.20});
export const centralStop=w=>w?.terminalOne?.stops?.get("willowfin-central");
export function centralLocal(s,x,z){return {u:z-s.y-.5,v:s.x+.5-x};}
const clamp=n=>Math.max(0,Math.min(1,n));
export function centralRampLift(v){
 const b=CENTRAL_BRIDGE,t=clamp((v-b.start)/(b.landing-b.start));
 return b.rise*t;
}
export function centralDeckAt(w,x,z){
 const s=centralStop(w);if(!s)return null;
 const {u,v}=centralLocal(s,x,z),b=CENTRAL_BRIDGE,h=CENTRAL_HALL;
 if(v>=b.landing&&v<=b.end&&u>=CENTRAL_RAMPS.at(-1)-b.width/2&&u<=CENTRAL_RAMPS[0]+b.width/2)return s.height+b.rise;
 if(v>b.start&&v<b.landing&&CENTRAL_RAMPS.some(a=>Math.abs(a-u)<=b.width/2))return s.height+centralRampLift(v);
 if(Math.abs(v)<=h.half&&u>=h.west-.1&&u<=h.east+.68)return s.height+.02;
 return null;
}
export function centralBlocked(w,x,z,r=0){
 const s=centralStop(w);if(!s)return false;
 const {u,v}=centralLocal(s,x,z),h=CENTRAL_HALL,b=CENTRAL_BRIDGE;
 const touches=(a,c,lo,hi)=>a+r>lo&&a-r<hi&&c;
 const doorway=Math.abs(v)+r<h.door;
 if(Math.abs(v-h.platformDoor)+r>=.96&&touches(u,Math.abs(v)<h.half+r,h.west-.15,h.west+.14))return true;
 if(!doorway&&touches(u,Math.abs(v)<h.half+r,h.east-.14,h.east+.15))return true;
 if(Math.abs(Math.abs(v)-h.half)<r+.13&&u>h.west-r&&u<h.east+r)return true;
 // Interior restroom partitions. The openings face the center of the hall.
 if(u>4.1-r&&u<8.42+r&&(Math.abs(v-5.1)<.12+r||v>5.1&&Math.abs(u-6.27)<.11+r)&&Math.min(Math.abs(u-5.08),Math.abs(u-7.33))+r>.63)return true;
 // The only route across the tracks is over the enclosed footbridge. Fences
 // cover the full passenger area while keeping the rail clearance unobstructed.
 if(v-r>=b.landing&&v+r<=b.end&&u>=CENTRAL_RAMPS.at(-1)-.65&&u<=CENTRAL_RAMPS[0]+.65)return false;
 if(Math.abs(v)<10.1&&CENTRAL_TRACKS.some(a=>Math.abs(a-u)<.65+r))return true;
 if(v>b.start+.25&&v<b.landing&&CENTRAL_RAMPS.some(a=>Math.abs(Math.abs(a-u)-b.width/2)<.075+r))return true;
 if(v>b.end-r&&v<b.end+r+.08&&u>=CENTRAL_RAMPS.at(-1)-.82&&u<=CENTRAL_RAMPS[0]+.82)return true;
 return false;
}
