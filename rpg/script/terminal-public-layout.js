// One floor plan for movement, collision, scenery, lighting and wayfinding.
// u runs toward the village; v runs west along the platforms.
export const CENTRAL_TRACKS=Object.freeze([0,-3.5,-7,-10.5]);
export const CENTRAL_RAMPS=Object.freeze(CENTRAL_TRACKS.map(u=>u+2.35));
export const CENTRAL_BRIDGE=Object.freeze({start:-5.85,landing:6.00,end:8.18,rise:4.18,width:1.20});
export const STATION_ROOMS=Object.freeze([
 {id:"platforms",u0:2.82,u1:8.50,v0:-7.75,v1:.8,height:3.9},
 {id:"tickets",u0:2.82,u1:8.50,v0:.8,v1:8,height:3.75},
 {id:"waiting",u0:2.82,u1:8.50,v0:8,v1:18,height:4.12},
 {id:"lobby",u0:8.50,u1:14.50,v0:-6,v1:18,height:6.25},
 {id:"restrooms",u0:14.50,u1:20,v0:-6,v1:1.2,height:3.7},
 {id:"market",u0:14.50,u1:20,v0:1.2,v1:18,height:4.15}
].map(Object.freeze));
export const STATION_APRON=Object.freeze({u0:9.15,u1:13.1,v0:-7.45,v1:-6});
export const STATION_DESTINATIONS=Object.freeze({
 entrance:[11.12,-7],lobby:[11.12,-1.8],ticket:[5.36,4.55],market:[16.7,9.5],
 waiting:[6.6,13.6],facilities:[16.15,-2.6],platformCorridor:[6.7,-4.1],platformDoor:[2.82,-6.53]
});
const wall=(axis,at,from,to,style="brick",name="")=>Object.freeze({axis,at,from,to,style,name});
// Doorways are gaps in these segments rather than decorative decals on a solid wall.
function cut(axis,at,start,end,doors,style="brick"){
 const out=[];let atAlong=start;
 for(const [a,b,name] of doors){if(a>atAlong)out.push(wall(axis,at,atAlong,a,style));out.push(wall(axis,at,a,b,"door",name));atAlong=b;}
 if(atAlong<end)out.push(wall(axis,at,atAlong,end,style));
 return out;
}
export const STATION_WALLS=Object.freeze([
 ...cut("u",2.82,-7.75,18,[[-7.49,-5.57,"PLATFORMS"]],"window"),
 wall("v",-7.75,2.82,8.5,"brick"),wall("u",8.5,-7.75,-6,"brick"),
 ...cut("v",-6,8.5,20,[[9.63,12.67,"WILLOWFIN CENTRAL"]],"window"),
 wall("v",18,2.82,8.5,"window"),wall("v",18,8.5,14.5,"window"),wall("v",18,14.5,20,"window"),
 wall("u",20,-6,1.2,"brick"),wall("u",20,1.2,18,"window"),
 ...cut("u",8.5,-6,18,[[-5.2,-2.65,"PLATFORMS 1–4"],[2.45,6.05,"TICKETS"],[11.5,15.2,"WAITING ROOM"]],"pier"),
 ...cut("v",.8,2.82,8.5,[[6.05,7.85,"TICKET OFFICE"]],"brick"),
 ...cut("v",8,2.82,8.5,[[5.35,7.3,"WAITING ROOM"]],"brick"),
 ...cut("u",14.5,-6,18,[[-3.7,-1.2,"RESTROOMS"],[3.42,6.58,"MARKET HALL"],[10.45,14.14,"MARKET HALL"]],"pier"),
 wall("v",1.20,14.5,20,"brick"),wall("v",-2.55,17.44,20,"partition"),
 ...cut("u",17.44,-6,1.2,[[-5.15,-3.65,"RESTROOM"],[-1.72,-.12,"ACCESSIBLE RESTROOM"]],"partition"),
 wall("v",10.2,17.85,20,"pier")
]);
export const STATION_FIXTURES=Object.freeze([
 [12.90,-3.75,.62,1.21], [4.08,4.55,.84,2.55],
 [18.75,5.0,1.04,2.4], [18.75,14.6,1.04,2.5],
 [4.50,10.2,.88,2.10],[4.50,15.6,.88,2.10],[7.48,16.55,.88,2.12],
 [19.30,-4.5,.76,.88],[19.30,-.73,.76,.88]
].map(Object.freeze));
export const centralStop=w=>w?.terminalOne?.stops?.get("willowfin-central");
export const centralLocal=(s,x,z)=>({u:z-s.y-.5,v:s.x+.5-x});
const clamp=n=>Math.max(0,Math.min(1,n));
const inRoom=(q,u,v,margin=0)=>u>=q.u0-margin&&u<=q.u1+margin&&v>=q.v0-margin&&v<=q.v1+margin;
export const stationRoomAt=(u,v,margin=0)=>STATION_ROOMS.find(q=>inRoom(q,u,v,margin))??null;
export const stationOwnedGround=(u,v,margin=0)=>!!stationRoomAt(u,v,margin)||inRoom(STATION_APRON,u,v,margin);
export function centralRampLift(v){const b=CENTRAL_BRIDGE;return b.rise*clamp((v-b.start)/(b.landing-b.start));}
export function centralDeckAt(w,x,z){
 const s=centralStop(w);if(!s)return null;
 const {u,v}=centralLocal(s,x,z),b=CENTRAL_BRIDGE;
 if(v>=b.landing&&v<=b.end&&u>=CENTRAL_RAMPS.at(-1)-b.width/2&&u<=CENTRAL_RAMPS[0]+b.width/2)return s.height+b.rise;
 if(v>b.start&&v<b.landing&&CENTRAL_RAMPS.some(a=>Math.abs(a-u)<=b.width/2))return s.height+centralRampLift(v);
 if(stationOwnedGround(u,v,.075))return s.height+.02;
 return null;
}
export function centralGroundGrade(w,x,z,base){
 const s=centralStop(w);if(!s)return base;
 const {u,v}=centralLocal(s,x,z);
 if(u<2.7||!stationOwnedGround(u,v,1.2))return base;
 if(stationOwnedGround(u,v,.1))return s.height-.16;
 const d=Math.min(...[...STATION_ROOMS,STATION_APRON].map(a=>Math.hypot(Math.max(a.u0-u,0,u-a.u1),Math.max(a.v0-v,0,v-a.v1))));
 const t=clamp((d-.1)/1.1);return s.height-.16+(base-s.height+.16)*t*t*(3-2*t);
}
export function centralBlocked(w,x,z,r=0){
 const s=centralStop(w);if(!s)return false;
 const {u,v}=centralLocal(s,x,z),b=CENTRAL_BRIDGE;
 if(u < -12 || u > 21 || v < -11 || v > 19)return false;
 for(const {axis,at,from,to,style} of STATION_WALLS){
  if(style==="door")continue;
  const across=axis==="u"?u:v,along=axis==="u"?v:u;
  if(Math.abs(across-at)<r+.13&&along+r>from&&along-r<to)return true;
 }
 if(STATION_FIXTURES.some(([a,c,width,depth])=>Math.abs(u-a)<width/2+r&&Math.abs(v-c)<depth/2+r))return true;
 if(v-r>=b.landing&&v+r<=b.end&&u>=CENTRAL_RAMPS.at(-1)-.65&&u<=CENTRAL_RAMPS[0]+.65)return false;
 if(Math.abs(v)<10.1&&CENTRAL_TRACKS.some(a=>Math.abs(a-u)<.65+r))return true;
 if(v>b.start+.25&&v<b.landing&&CENTRAL_RAMPS.some(a=>Math.abs(Math.abs(a-u)-b.width/2)<.075+r))return true;
 if(v>b.end-r&&v<b.end+r+.08&&u>=CENTRAL_RAMPS.at(-1)-.82&&u<=CENTRAL_RAMPS[0]+.82)return true;
 return false;
}
