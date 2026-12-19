import {platformBarrierBlocked} from "./terminal-platform-gates.js?v=fleet-1-full-size-1-east-loop-1-extra-trains-1-all-coach-doors-1";
import {PARK_LEVEL,inBoardwalkBasin} from "./theme-park-world.js?v=boardwalk-access-1";
// One floor plan for movement, collision, scenery, lighting and wayfinding.
// u runs toward the village; v runs west along the platforms.
export const CENTRAL_TRACKS=Object.freeze([0,-11,-22,-33]);
// Four independent train sheds, each oriented along its own rail.
export const TRAIN_HALLS=Object.freeze(CENTRAL_TRACKS.map((track,i)=>Object.freeze({
 id:i+1,track,u0:track-(i===0?3.45:2.70),u1:track+(i===0?4.70:4.40),v0:[-9,1,6,3][i],v1:[28,28,28,28][i],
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
// A continuous forecourt replaces the narrow raised strip outside the main door.
const ENTRANCE_APPROACH=Object.freeze({u0:6.4,u1:20.15,v0:-17.75,v1:-6});
export const STATION_DESTINATIONS=Object.freeze({
 entrance:[11.12,-7],lobby:[11.12,-1.8],ticket:[5.36,4.55],market:[16.7,9.5],
 waiting:[6.6,13.6],facilities:[16.15,-3.25],platformCorridor:[6.7,-4.1],platformDoor:[2.82,-6.53]
});
const wall=(axis,at,from,to,style="brick",name="")=>Object.freeze({axis,at,from,to,style,name});
// Doorways are gaps in these segments rather than decorative decals on a solid wall.
function cut(axis,at,start,end,doors,style="brick"){
 const out=[];let atAlong=start;
 for(const [a,b,name] of doors){if(a>atAlong)out.push(wall(axis,at,atAlong,a,style));out.push(wall(axis,at,a,b,"door",name));atAlong=b;}
 if(atAlong<end)out.push(wall(axis,at,atAlong,end,style));
 return out;
}
export const RESTROOMS=Object.freeze([
 {name:"MEN",v0:-6,v1:-2.4,back:-6,front:-4.18,entry:-3.16,sinkV:-2.81},
 {name:"WOMEN",v0:-2.4,v1:1.2,back:1.2,front:-.62,entry:-1.57,sinkV:-2.00}
]);
export const RESTROOM_STALLS=Object.freeze([[15.86,17.05],[17.05,18.24],[18.24,20]]);
export const RESTROOM_BLOCKS=Object.freeze(RESTROOMS.flatMap(q=>[
 [15.51,q.back+(q.front-q.back)*.68,.16,2.10],
 [18.38,q.sinkV,2.72,.65],
 ...RESTROOM_STALLS.flatMap(([a,b])=>{
  const wide=b-a>1.6,door=wide?1.23:.81,mid=(a+b)/2,side=(b-a-door)/2;
  return [
   [a,(q.back+q.front)/2,.10,Math.abs(q.back-q.front)],
   [a+side/2,q.front,side,.12],[b-side/2,q.front,side,.12],
   [b-.075,q.front-Math.sign(q.front-q.back)*.39,.084,.78],
   [mid,q.back+Math.sign(q.front-q.back)*.37,.54,.66]
  ];
 })
]));
export const STATION_WALLS=Object.freeze([
 ...cut("u",2.82,-7.75,18,[[-7.49,-5.57,"PLATFORM 1"]],"window"),
 wall("v",-7.75,2.82,8.5,"brick"),wall("u",8.5,-7.75,-6,"brick"),
 ...cut("v",-6,8.5,14.5,[[9.12,13.12,"WILLOWFIN CENTRAL"]],"window"),wall("v",-6,14.5,20),
 ...cut("v",18,2.82,8.5,[[4.64,8.02,"LOWER CONCOURSE"]],"window"),
 wall("u",4.48,18,28),wall("u",8.50,18,28),wall("v",18,8.5,14.5,"window"),wall("v",18,14.5,20,"window"),
 wall("u",20,-6,1.2,"brick"),wall("u",20,1.2,18,"window"),
 ...cut("u",8.5,-6,18,[[-5.2,-2.65,"PLATFORM 1"],[2.45,6.05,"TICKETS"],[11.5,15.2,"WAITING ROOM"]],"pier"),
 ...cut("v",.8,2.82,8.5,[[6.05,7.85,"TICKET OFFICE"]],"brick"),
 ...cut("v",8,2.82,8.5,[[5.35,7.3,"WAITING ROOM"]],"brick"),
 ...cut("u",14.5,-6,18,[[-4.05,-2.57,"MEN"],[-2.23,-.87,"WOMEN"],[3.42,6.58,"MARKET HALL"],[10.45,14.14,"MARKET HALL"]],"pier"),
 wall("v",1.20,14.5,20,"brick"),wall("v",-2.40,14.5,20,"brick"),
 wall("v",10.2,17.85,20,"pier")
]);
export const STATION_FIXTURES=Object.freeze([
 [13.55,-3.75,.68,.92], [13.58,.96,.80,2.32], [4.08,4.55,.84,2.55],
 [18.75,5.0,1.04,2.4], [18.75,14.6,1.04,2.5],
 [4.50,10.2,.88,2.10],[4.50,15.6,.88,2.10],[7.48,16.55,.88,2.12],
 ...RESTROOM_BLOCKS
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
export const TERMINAL_RAIL_PORTAL_HALF_WIDTH=1.42;
 export const ROUTE_PLATFORM_TOP=.02;
 export const WESTWOOD_LINK=Object.freeze({near:2.10,far:-5.43,start:.34,end:6.84,width:1.06,rise:2.57,deckDepth:1.25});
 export function westwoodFootbridge(u,v){
  const b=WESTWOOD_LINK,h=b.width/2;
  if(v>=b.end&&v<=b.end+b.deckDepth&&u>=b.far-h&&u<=b.near+h)return b.rise;
  if(v>=b.start&&v<b.end&&[b.near,b.far].some(a=>Math.abs(u-a)<=h))return b.rise*(v-b.start)/(b.end-b.start);
  return null;
 }
 // The near edge of each usable platform is exactly the same elevation the
 // boarding bridge and the player use. The terrain below remains a track well.
 export const BOARDWALK_WALK=Object.freeze({u:11.8,half:1.45,south:-1.2,crestSouth:-8,crestNorth:-16.4,north:-33.2,rise:1.95,houseShift:2,platformEdge:4.78,platformLip:1.06,platformNorth:-5.55,platformSouth:7,piers:Object.freeze([-4.1,-16.75,-23.4,-28.7])});
 export const boardwalkBridgeProfile=base=>[[BOARDWALK_WALK.south,base],[BOARDWALK_WALK.crestSouth,base+BOARDWALK_WALK.rise],[BOARDWALK_WALK.crestNorth,base+BOARDWALK_WALK.rise],[BOARDWALK_WALK.north,PARK_LEVEL]];
 export function boardwalkBridgeHeight(base,v){
  const points=boardwalkBridgeProfile(base);
  if(v>points[0][0]||v<points.at(-1)[0])return null;
  for(let i=1;i<points.length;i++){
   const [a,h]=points[i-1],[b,k]=points[i];
   if(v>=b)return h+(k-h)*(v-a)/(b-a);
  }
  return null;
 }
 export function boardwalkBridgeTile(w,x,z){
  const s=w.terminalOne?.stops.get("starlight-boardwalk"),b=BOARDWALK_WALK;
  return !!s&&Math.abs(x-s.x-b.u)<b.half+.60&&z-s.y<=b.south+.5&&z-s.y>=b.north-.5;
 }
 export function boardwalkGuardRuns(){
  const b=BOARDWALK_WALK,u=b.platformEdge-.055,n=b.platformNorth+.045,s=b.platformSouth-.065,e=b.u+b.half;
  return [[b.platformLip+.065,n,u,n],[u,n,u,n+.75],
   [b.platformLip+.065,s,u,s],[u,s,u,s-1.26],
   [10.56,1.64,e,1.64],[e,1.64,e,b.south-.16]];
 }
 export function boardwalkRetiredPlatform(w,x,z){
  const s=w.terminalOne?.stops.get("starlight-boardwalk");if(!s)return false;
  const u=x-s.x-.5,v=z-s.y-.5;
  return u>.60&&u<4.9&&v>=-7.12&&v<BOARDWALK_WALK.platformNorth+.19;
 }
 export function boardwalkFootbridgeBlocked(w,x,z,r){
  const stop=w.terminalOne?.stops.get("starlight-boardwalk");if(!stop)return false;
  const u=x-stop.x-.5,v=z-stop.y-.5,b=BOARDWALK_WALK;
  if(v<b.south-.12&&v>b.north+.45&&Math.abs(Math.abs(u-b.u)-b.half)<r+.035)return true;
  for(const [a,z0,c,z1] of boardwalkGuardRuns()){
   const dx=c-a,dz=z1-z0,t=clamp(((u-a)*dx+(v-z0)*dz)/(dx*dx+dz*dz));
   if(Math.hypot(u-a-t*dx,v-z0-t*dz)<r+.045)return true;
  }
  return false;
 }
 export function regionalPlatformDeckAt(w,x,z){
  const tracks=w.terminalOne?.platforms;if(!tracks)return null;
  for(const s of tracks){
   const dx=x-s.x-.5,dz=z-s.y-.5,u=s.rotation===1?dz:dx,v=s.rotation===1?-dx:dz;
   if(s.stationId==="starlight-boardwalk"){
    const b=BOARDWALK_WALK,base=s.height+ROUTE_PLATFORM_TOP;
    if(Math.abs(u-b.u)<=b.half){const h=boardwalkBridgeHeight(base,v);if(h!==null)return h;}
    if(u>=b.platformLip&&u<=b.platformEdge&&v>=b.platformNorth&&v<=b.platformSouth||
       u>=4.42&&u<=10.57&&Math.abs(v)<=5.65||
       u>=10.40&&u<=b.u+b.half&&v>=b.south-.035&&v<=1.68)return base;
    continue;
   }
   if(s.stationId==="terminal-one-intermediate"){const link=westwoodFootbridge(u,v);if(link!==null)return s.height+ROUTE_PLATFORM_TOP+link;}
   if(Math.abs(v)<=7&&u>=.645&&u<=2.395||
      s.stationId==="terminal-one-intermediate"&&Math.abs(v)<=6.5&&u>=-5.67&&u<=-3.97)return s.height+ROUTE_PLATFORM_TOP;
  }
  return null;
 }
 export function terminalTrackGround(w,x,z,base){
  const bucket=w.terminalOne?.trackWells?.get(Math.floor(x)+","+Math.floor(z));if(!bucket)return base;
  let low=base;
  for(const s of bucket){
   const t=clamp(((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/s.d2);
   const d=Math.hypot(x-s.a.x-t*s.dx,z-s.a.z-t*s.dz);
   if(d>=.66)continue;
   const bottom=s.a.y+(s.b.y-s.a.y)*t-.15,f=clamp((d-.48)/.18);
   low=Math.min(low,bottom+(base-bottom)*f*f*(3-2*f));
  }
  return low;
 }
// The crossing is lower than the railroad, not a hole that captures people
// walking across its roof. Only approaching from a descending flight enters it.
const useLower=(w,s,u,v)=>{
 if(!lowerAt(u,v))return false;
 const p=w.assetPlayer;
 if(!p||p.mapId&&p.mapId!==w.id)return false;
 if(p.stationTunnel)return true;
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
 const q=centralLocal(s,p.x/w.tileSize,p.y/w.tileSize);
 return q.v>=TERMINAL_LOWER.v0-.6&&stairAt(q.u,q.v);
};
export function syncCentralTunnel(w,p,oldX,oldZ){
 const s=centralStop(w);if(!s){p.stationTunnel=false;return;}
 const t=w.tileSize,{u,v}=centralLocal(s,p.x/t,p.y/t),q=centralLocal(s,oldX/t,oldZ/t);
 p.stationTunnel=lowerAt(u,v)&&((p.stationTunnel&&lowerAt(q.u,q.v))||q.v>=TERMINAL_LOWER.v0-.6&&stairAt(q.u,q.v));
}
export function centralSavedTunnel(w,x,z,stored){
 const s=centralStop(w);if(!s||stored===false)return false;
 const {u,v}=centralLocal(s,x,z),r=.11;
 return u>TERMINAL_LOWER.u0+r&&u<TERMINAL_LOWER.u1-r&&v>=TERMINAL_LOWER.v0&&v<TERMINAL_LOWER.v1-r;
}
const owned=(u,v,m=0)=>stationOwnedGround(u,v,m)||TRAIN_HALLS.some(h=>inRoom(h,u,v,m))||lowerAt(u,v,m);
export const terminalStationClearing=(u,v)=>owned(u,v,.81)||inRoom(ENTRANCE_APPROACH,u,v,.18);
export function centralDeckAt(w,x,z){
 const s=centralStop(w);if(!s)return null;
 const {u,v}=centralLocal(s,x,z);
 if(useLower(w,s,u,v))return s.height+.02-TERMINAL_LOWER.depth;
 if(stairAt(u,v))return s.height+.02-centralRampDrop(v);
 if(stationOwnedGround(u,v,.075)||TRAIN_HALLS.some(h=>u>=h.track+(h.id===1?.82:.65)&&inRoom(h,u,v,.035)))return s.height+.02;
 return null;
}
// Camera volume matching the real lower concourse and its sloped approaches.
export function centralLowerView(w,x,z){
 const s=centralStop(w);if(!s)return null;
 const {u,v}=centralLocal(s,x,z);
 if(useLower(w,s,u,v))return {floor:s.height+.02-TERMINAL_LOWER.depth,roof:s.height+.02-TERMINAL_LOWER.depth+2.82};
 if(stairAt(u,v))return {floor:s.height+.02-centralRampDrop(v),roof:s.height+.02-centralRampDrop(v)+2.78};
 return null;
}
export function centralGroundGrade(w,x,z,base){
 const s=centralStop(w);if(!s)return base;
 const {u,v}=centralLocal(s,x,z);
 // Grade both shoulders, not just the narrow center path. The feather
 // is wide enough that it meets the native lawn without leaving a trench.
 const pad=ENTRANCE_APPROACH,du=Math.max(pad.u0-u,0,u-pad.u1),dv=Math.max(pad.v0-v,0,v-pad.v1);
 const t0=1-clamp(Math.hypot(du/4.2,dv/8));
 const blend=t0*t0*(3-2*t0),deck=s.height+ROUTE_PLATFORM_TOP;
 const grade=y=>y+(deck-y)*blend;
 // Support the open end of the platform with a smooth shoulder instead of a cutout.
 if(v< -8.5&&v> -14.5&&u>-.85&&u<4.6){
  const along=clamp((-v-8.5)/6),side=clamp(Math.max(0,u-3.3,-u-.30)/1.30);
  const fade=(1-along*along*(3-2*along))*(1-side*side*(3-2*side));
  return grade(base+(s.height-.16-base)*fade);
 }
 if(u<-40||u>25||v<-14||v>36||!owned(u,v,4.2))return grade(base);
 // Don't change the active alignment or the terrain height under its rails.
 if(Math.abs(u)<.86){
  const h=TRAIN_HALLS[0],d=Math.max(h.v0-v,0,v-h.v1),t=clamp(d/2);
  return s.height-.18+(base-s.height+.18)*t*t*(3-2*t);
 }
 if(owned(u,v,.10))return grade(s.height-.16);
 const d=Math.min(...[...STATION_ROOMS,STATION_APRON,...TRAIN_HALLS,TERMINAL_LOWER].map(a=>Math.hypot(Math.max(a.u0-u,0,u-a.u1),Math.max(a.v0-v,0,v-a.v1))));
 const t=clamp((d-.1)/4.1);return grade(s.height-.16+(base-s.height+.16)*t*t*(3-2*t));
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
 const p=w.assetPlayer,above=p?.devFlying===true;
 const origin=p&&centralLocal(s,p.x/w.tileSize,p.y/w.tileSize);
 const inside=!above&&origin&&p?.stationTunnel&&lowerAt(origin.u,origin.v);
 const entering=!above&&origin&&origin.v>=b.v0-.6&&stairAt(origin.u,origin.v);
 if((inside||entering)&&v>=b.v0-.36&&lowerAt(u,v,.24+r)){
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
  if(platformBarrierBlocked(h,u,v,r,w.terminalOneClock))return true;
  if(insideV&&Math.abs(u-h.u0)<n)return true;
  if(insideV&&Math.abs(u-h.u1)<n&&!(h.id===1&&v>=-7.75&&v<=18))return true;
  if((Math.abs(v-h.v0)<n||Math.abs(v-h.v1)<n)&&u>h.u0-r&&u<h.u1+r&&!(v>27&&opening)&&Math.abs(u-h.track)>=TERMINAL_RAIL_PORTAL_HALF_WIDTH-n)return true;
  if(h.id!==1&&Math.abs(u-h.track)<.40+r&&[h.v0-1.02,h.v1+1.05].some(a=>Math.abs(v-a)<.14+r))return true;
  if(h.id!==1&&Math.abs(u-h.u1+.38)<.34+r&&[h.v0+3.85,12.5,16.95].some(a=>Math.abs(v-a)<.925+r))return true;
 }
 if(Math.abs(v-28)<n&&!opening&&u>4.48-r&&u<8.5+r)return true;
 return false;
}

 // Non-central station structures sit on a graded pad, continuous with their
 // platform decks and public approach. Track wells remain below the railhead.
 export function regionalPlatformGround(w,x,z,base){
  const stops=w.terminalOne?.platforms;if(!stops)return base;
  for(const s of stops){
   const dx=x-s.x-.5,dz=z-s.y-.5;
   if(Math.abs(dx)>19||Math.abs(dz)>19)continue;
   const u=s.rotation===1?dz:dx,v=s.rotation===1?-dx:dz;
   if(s.stationId==="starlight-boardwalk"){
    const edge=Math.hypot(Math.max(-1.05-u,0,u-13.4),Math.max(0,-7.0-v,v-7.25));
    const t=clamp(edge/(v<0?7.25:11.5)),fade=t*t*(3-2*t),level=s.height-(Math.abs(u)<.57?.19:.045);
    const pad=level+(base-level)*fade;
    let h=0,near=Infinity;
    for(const g of w.terminalOne.boardwalkBanks?.get(Math.floor(x)+","+Math.floor(z))??[]){
     const q=clamp(((x-g.a.x)*g.dx+(z-g.a.z)*g.dz)/g.d2),d=Math.hypot(x-g.a.x-q*g.dx,z-g.a.z-q*g.dz);
     if(d<near){near=d;h=g.a.y+(g.b.y-g.a.y)*q;}
    }
    if(!Number.isFinite(near))return pad;
    const l=clamp((near-.45)/3.1),m=clamp((v+12.05)/.85);
    return pad+(h-.20-pad)*(1-l*l*(3-2*l))*m*m*(3-2*m);
   }
   const left=s.stationSize===4?-13:s.stationId==="terminal-one-intermediate"?-5.75:-.60;
   const d=Math.hypot(Math.max(left-u,0,u-9.55),Math.max(0,Math.abs(v)-8.7));
   if(d>=3.8)continue;
   const track=Math.abs(u)<.57||(s.stationId==="terminal-one-intermediate"||s.stationId==="starlight-boardwalk")&&Math.abs(u+3.5)<.57;
   const level=s.height-(track?.15:.02),t=clamp(d/3.8);
   return level+(base-level)*t*t*(3-2*t);
  }
  return base;
 }

// A layout update may put an old position against a new fence or door.
 // Keep legitimate rail visits in Boardwalk by recovering to its wide platform.
export function safeBoardwalkSavePosition(w,p,x,y,walkable){
 const t=w.tileSize,s=w.terminalOne?.stops.get("starlight-boardwalk");
 if(!s||p.boardwalkRailVisit!==true||!inBoardwalkBasin(x/t,y/t))return null;
 for(const [u,v] of [[3.1,0],[2.75,.65],[3.2,-.65]]){
  const sx=(s.x+.5+u)*t,sy=(s.y+.5+v)*t;
  if(walkable(sx,sy))return {x:sx,y:sy,mapId:"outside",facing:"right"};
 }
 return null;
}
