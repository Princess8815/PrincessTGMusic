import {COACH,COACH_SIZE} from "./passenger-coach-layout.js?v=clear-aisle-1-boarding-solid-1-all-coach-doors-1";

import {terminalExpressCarAt,terminalOneFleet} from "./terminal-one-route.js?v=coach-1-graded-ribbon-1-station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {terminalGateOpen,PLATFORM_GATE} from "./terminal-platform-gates.js?v=fleet-1-full-size-1-east-loop-1-extra-trains-1-all-coach-doors-1";
import {EXPRESS_CARS,EXPRESS_DOOR,EXPRESS_HULL} from "./starlight-train-exterior.js?v=coach-1-full-size-1-boarding-solid-1-vestibule-scale-1-extra-trains-1";

export function expressPassengerDoorsOpen(train){
 if(!train.waiting||!train.station||train.schedule.turnback==="turning")return 0;
 const test=train.schedule.headway===1;
 const f=Math.max(0,Math.min(1,train.schedule.stopElapsed/(test?.030:.055),train.remaining/(test?.035:.075)));
 return f*f*(3-2*f);
}
export function expressPlatformSide(train,yaw){
 const sign=train.schedule.track===2?-1:1,s=train.station?.rotation===1?-Math.sin(yaw):Math.cos(yaw);
 return sign*s<0?-1:1;
}
export function terminalWalkDoors(w,x,z,minute=w.terminalOneClock){
 if(!w.terminalOne||![...w.terminalOne.stops.values()].some(s=>Math.abs(x-s.x-.5)<12&&Math.abs(z-s.y-.5)<12))return [];
 const out=[];
 for(const train of terminalOneFleet(w,minute)){
  const station=train.station;
  if(!station||expressPassengerDoorsOpen(train)<.85||station.stationId==="willowfin-central"&&terminalGateOpen(minute)<.92)continue;
  for(let i=0;i<EXPRESS_CARS;i++){
   const p=terminalExpressCarAt(train,i),yaw=Math.atan2(-p.dx,-p.dz),side=expressPlatformSide(train,yaw);
   const fx=Math.sin(yaw),fz=Math.cos(yaw),nx=fz*side,nz=-fx*side,offset=expressDoorOffset(i);
   const dx=p.x+fx*offset,dz=p.z+fz*offset;
   if(Math.hypot(x-dx,z-dz)>7)continue;
   if(station.stationId==="willowfin-central"&&Math.abs(dx-station.x-.5)>PLATFORM_GATE.halfOpening-EXPRESS_DOOR.halfWidth)continue;
   out.push({train,station,car:i,open:expressPassengerDoorsOpen(train),x:dx,z:dz,y:p.y,nx,nz,fx,fz,side,
    ground:(path)=>({x:dx+nx*path,z:dz+nz*path})});
  }
 }
 return out;
}
export const expressDoorOffset=i=>i===2?-EXPRESS_DOOR.offset:EXPRESS_DOOR.offset;
export const BOARD_EDGE=EXPRESS_DOOR.side+.058;
export const railDoorDepth=(d,x,z)=>(x-d.x)*d.nx+(z-d.z)*d.nz;
export const railDoorAlong=(d,x,z)=>(x-d.x)*d.fx+(z-d.z)*d.fz;
export function railVestibulePoint(d,x,z,r=.23){
 const side=d.side,depth=railDoorDepth(d,x,z),edge=COACH.wall+COACH.wallDepth/2+r+.014;
 const start=side<0?edge:COACH_SIZE.width-edge;
 const dz=railDoorAlong(d,x,z),along=Math.max(-.43,Math.min(.43,dz));
 return {x:start+(depth-BOARD_EDGE)*side,z:COACH.doorZ+along};
}
export const withinRailDoor=(d,x,z,r)=>Math.abs(railDoorAlong(d,x,z))<=EXPRESS_DOOR.halfWidth*d.open-r-.014;
export function crossesTrainDoor(d,x0,z0,x,z,radius=.23){
 const a=railDoorDepth(d,x0,z0),b=railDoorDepth(d,x,z);
 if(a<BOARD_EDGE-.025||b>BOARD_EDGE||b<.30||a-b>.82||a-b<.001)return false;
 const f=Math.max(0,(a-BOARD_EDGE)/(a-b)),sx=x0+(x-x0)*f-d.x,sz=z0+(z-z0)*f-d.z;
 return Math.abs(sx*d.fx+sz*d.fz)<=Math.max(0,EXPRESS_DOOR.halfWidth*d.open-radius-.012);
}

// A stopped 3D train is solid outside the real door. Never let the camera
// enter its exhibit cabin, which is only scenery and has no ride state.
export function stoppedTrainContact(w,x,z,radius,minute,foot){
 if(![...w.terminalOne.stops.values()].some(s=>Math.abs(x-s.x-.5)<12&&Math.abs(z-s.y-.5)<12))return null;
 for(const train of terminalOneFleet(w,minute)){
  if(!train.waiting||!train.station)continue;
  for(let i=0;i<EXPRESS_CARS;i++){
   const p=terminalExpressCarAt(train,i),n=Math.hypot(p.dx,p.dz)||1,fx=p.dx/n,fz=p.dz/n;
   const nx=fz,nz=-fx,dx=x-p.x,dz=z-p.z,side=dx*nx+dz*nz,along=dx*fx+dz*fz;
   if(foot<p.y-.55||foot>p.y+2||Math.abs(side)>=EXPRESS_HULL[1][0]+radius+.055||Math.abs(along)>=EXPRESS_HULL[1][1]+radius)continue;
   return {x:p.x+fx*along,z:p.z+fz*along,nx,nz,side,station:train.station};
  }
 }
 return null;
}
