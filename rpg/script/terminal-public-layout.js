// One floor plan for movement, collision, scenery, lighting and wayfinding.
// u runs toward the village; v runs west along the platforms.
export const CENTRAL_TRACKS=Object.freeze([0,-11,-22,-33]);
// Four independent train sheds, each oriented along its own rail.
export const TRAIN_HALLS=Object.freeze(CENTRAL_TRACKS.map((track,i)=>Object.freeze({
 id:i+1,track,u0:track-2.70,u1:track+(i===0?3.15:4.40),v0:[-9,1,6,3][i],v1:[28,28,28,28][i],
 ramp:track+(i===0?1.93:2.65),color:[0x276b65,0x436b91,0x8b6031,0x754b76][i]
})));
export const TERMINAL_LOWER=Object.freeze({u0:TRAIN_HALLS.at(-1).track-2.10,u1:7.74,v0:28,v1:31.55,depth:3.82,start:19,width:2.20});
export const TERMINAL_STAIRS=Object.freeze([6.30,...TRAIN_HALLS.map(h=>h.ramp)]);
export const STATION_ROOMS=Object.freeze([
 {id:"platforms",u0:2.82,u1:8.50,v0:-7.75,v1:.8,height:3.9},
 {id:"tickets",u0:2.82,u1:8.50,v0:.8,v1:8,height:3.75},
 {id:"downstairs",u0:4.48,u1:8.5,v0:18,v1:28,height:3.95},
 {id:"waiting",u0:2.82,u1:8.50,v0:8,v1:18,height:4.12},
 {id:"lobby",u0:8.50,u1:14.50,v0:-6,v1:18,height:6.25},
 {id:"restrooms",u0:14.50,u1:20,v0:-6,v1:1.2,height:3.7},
 {id:"market",u0:14.50,u1:20,v0:1.2,v1:18,height:4.15}
].map(Object.freeze));
export const STATION_APRON=Object.freeze({u0:8.75,u1:13.65,v0:-7.85,v1:-6});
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
 ...cut("u",2.82,-7.75,18,[[-7.49,-5.57,"PLATFORM 1"]],"window"),
 wall("v",-7.75,2.82,8.5,"brick"),wall("u",8.5,-7.75,-6,"brick"),
 ...cut("v",-6,8.5,20,[[9.12,13.12,"WILLOWFIN CENTRAL"]],"window"),
 ...cut("v",18,2.82,8.5,[[4.64,8.02,"LOWER CONCOURSE"]],"window"),
 wall("u",4.48,18,28),wall("u",8.50,18,28),wall("v",18,8.5,14.5,"window"),wall("v",18,14.5,20,"window"),
 wall("u",20,-6,1.2,"brick"),wall("u",20,1.2,18,"window"),
 ...cut("u",8.5,-6,18,[[-5.2,-2.65,"PLATFORM 1"],[2.45,6.05,"TICKETS"],[11.5,15.2,"WAITING ROOM"]],"pier"),
 ...cut("v",.8,2.82,8.5,[[6.05,7.85,"TICKET OFFICE"]],"brick"),
 ...cut("v",8,2.82,8.5,[[5.35,7.3,"WAITING ROOM"]],"brick"),
 ...cut("u",14.5,-6,18,[[-3.7,-1.2,"RESTROOMS"],[3.42,6.58,"MARKET HALL"],[10.45,14.14,"MARKET HALL"]],"pier"),
 wall("v",1.20,14.5,20,"brick"),wall("v",-2.55,17.44,20,"partition"),
 ...cut("u",17.44,-6,1.2,[[-5.15,-3.65,"RESTROOM"],[-1.72,-.12,"ACCESSIBLE RESTROOM"]],"partition"),
 wall("v",10.2,17.85,20,"pier")
]);
export const STATION_FIXTURES=Object.freeze([
 [13.58,.96,.80,2.32], [4.08,4.55,.84,2.55],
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
export function centralRampDrop(v){const b=TERMINAL_LOWER;return b.depth*clamp((v-b.start)/(b.v0-b.start));}
const lowerAt=(u,v,margin=0)=>inRoom(TERMINAL_LOWER,u,v,margin);
const stairAt=(u,v)=>v>=TERMINAL_LOWER.start&&v<TERMINAL_LOWER.v0&&TERMINAL_STAIRS.some(a=>Math.abs(u-a)<=TERMINAL_LOWER.width/2);
const owned=(u,v,m=0)=>stationOwnedGround(u,v,m)||TRAIN_HALLS.some(h=>inRoom(h,u,v,m))||lowerAt(u,v,m);
export const terminalStationClearing=(u,v)=>owned(u,v,.81);
export function centralDeckAt(w,x,z){
 const s=centralStop(w);if(!s)return null;
 const {u,v}=centralLocal(s,x,z);
 if(lowerAt(u,v))return s.height+.02-TERMINAL_LOWER.depth;
 if(stairAt(u,v))return s.height+.02-centralRampDrop(v);
 if(stationOwnedGround(u,v,.075)||TRAIN_HALLS.some(h=>u>=h.track+.65&&inRoom(h,u,v,.035)))return s.height+.02;
 return null;
}
// Camera volume matching the real lower concourse and its sloped approaches.
export function centralLowerView(w,x,z){
 const s=centralStop(w);if(!s)return null;
 const {u,v}=centralLocal(s,x,z);
 if(lowerAt(u,v))return {floor:s.height+.02-TERMINAL_LOWER.depth,roof:s.height+.02-TERMINAL_LOWER.depth+2.82};
 if(stairAt(u,v))return {floor:s.height+.02-centralRampDrop(v),roof:s.height+.02-centralRampDrop(v)+2.78};
 return null;
}
export function centralGroundGrade(w,x,z,base){
 const s=centralStop(w);if(!s)return base;
 const {u,v}=centralLocal(s,x,z);
 if(!owned(u,v,1.2))return base;
 // Don't change the active alignment or the terrain height under its rails.
 if(Math.abs(u)<.86)return inRoom(TRAIN_HALLS[0],u,v)?Math.min(base,s.height-.20):base;
 if(owned(u,v,.10))return s.height-.16;
 const d=Math.min(...[...STATION_ROOMS,STATION_APRON,...TRAIN_HALLS,TERMINAL_LOWER].map(a=>Math.hypot(Math.max(a.u0-u,0,u-a.u1),Math.max(a.v0-v,0,v-a.v1))));
 const t=clamp((d-.1)/1.1);return s.height-.16+(base-s.height+.16)*t*t*(3-2*t);
}
export function centralTerrainOpenings(w,x0,z0,x1,z1){
 const s=centralStop(w);if(!s)return [];
 const b=TERMINAL_LOWER;
 // The ceiling of the crossing stays below intact ground and rail. Only the
 // sloped entrances need terrain cutouts; their retaining walls line the cut.
 return TERMINAL_STAIRS.map(u=>({x:s.x+.5-b.v0,y:s.y+.5+u-b.width/2-.19,w:b.v0-b.start,h:b.width+.38}))
  .filter(q=>q.x<x1+1&&q.y<z1+1&&q.x+q.w>x0&&q.y+q.h>z0);
}
export function centralBlocked(w,x,z,r=0){
 const s=centralStop(w);if(!s)return false;
 const {u,v}=centralLocal(s,x,z),b=TERMINAL_LOWER;
 if(u< -37||u>21||v< -15||v>33)return false;
 const n=.11+r,opening=TERMINAL_STAIRS.some(a=>Math.abs(u-a)<b.width/2-n);
 if(lowerAt(u,v,.24+r)){
  if((v<b.v0+n&&!opening)||v>b.v1-n||u<b.u0+n||u>b.u1-n)return true;
  if(v>=b.v0)return false;
 }
 if(v>b.start+.17&&v<b.v0&&TERMINAL_STAIRS.some(a=>Math.abs(Math.abs(u-a)-b.width/2)<n))return true;
 for(const {axis,at,from,to,style} of STATION_WALLS){
  if(style==="door")continue;
  const across=axis==="u"?u:v,along=axis==="u"?v:u;
  if(Math.abs(across-at)<r+.13&&along+r>from&&along-r<to)return true;
 }
 if(STATION_FIXTURES.some(([a,c,width,depth])=>Math.abs(u-a)<width/2+r&&Math.abs(v-c)<depth/2+r))return true;
 for(const h of TRAIN_HALLS){
  const insideV=v>h.v0-r&&v<h.v1+r;
  if(insideV&&Math.abs(u-h.track)<.70+r)return true;
  if(insideV&&Math.abs(u-h.u0)<n)return true;
  if(insideV&&Math.abs(u-h.u1)<n&&!(h.id===1&&v>-7.44+r&&v< -5.62-r))return true;
  if((Math.abs(v-h.v0)<n||Math.abs(v-h.v1)<n)&&u>h.u0-r&&u<h.u1+r&&!(v>27&&opening))return true;
 }
 if(v>=18&&v<28&&Math.abs(v-28)<n&&!opening&&u>4.48-r&&u<8.5+r)return true;
 return false;
}
