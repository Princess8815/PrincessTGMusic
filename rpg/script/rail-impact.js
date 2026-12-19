import {EXPRESS_BASE,EXPRESS_CARS,EXPRESS_HULL,EXPRESS_WHEEL,EXPRESS_HALF_LENGTH} from "./starlight-train-exterior.js?v=coach-1-full-size-1-boarding-solid-1-vestibule-scale-1-extra-trains-1";
import {walkHeight} from "./landscape-3d.js?v=station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1";
import {liveTrains,serviceState} from "./railway-service.js?v=fleet-1-coach-1-full-size-1-level-boarding-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {terminalOnePose,terminalExpressCarAt} from "./terminal-one-route.js?v=coach-1-graded-ribbon-1-station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";

// Same offsets, body pieces and railhead height as the rendered consist.
const SPACING=1.7,CARS=3,BASE=.06,PLAYER_HEIGHT=.85;
const BODY=[[.345,.8,.12,.42],[.36,.785,.37,1.03],[.38,.81,1.005,1.155]];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const mix=(a,b,u)=>a+(b-a)*u;
const between=(p,a,b,z)=>p.y+PLAYER_HEIGHT>z+a&&p.y<z+b;
function boxHit(p,x,z,halfX,halfZ){
 const dx=x-clamp(x,-halfX,halfX),dz=z-clamp(z,-halfZ,halfZ);
 return dx*dx+dz*dz<p.radius*p.radius;
}
export function railBodyOverlap(p,pose){
 if(!pose||pose.waiting)return false;
 if(pose.terminal&&pose.expressTrack){
  for(let i=0;i<EXPRESS_CARS;i++){
   const car=terminalExpressCarAt(pose,i),n=Math.hypot(car.dx,car.dz)||1,fx=car.dx/n,fz=car.dz/n;
   const dx=p.x-car.x,dz=p.z-car.z,x=dx*fz-dz*fx,z=dx*fx+dz*fz,base=car.y+EXPRESS_BASE;
   for(const [w,d,low,high] of EXPRESS_HULL)if(between(p,low,high,base)&&boxHit(p,x,z,w,d))return true;
   const wheelY=base+EXPRESS_WHEEL.y,vert=wheelY-clamp(wheelY,p.y,p.y+PLAYER_HEIGHT);
   if(Math.abs(vert)<EXPRESS_WHEEL.radius)for(const s of [-1,1])for(const end of EXPRESS_WHEEL.axles)
    if(boxHit(p,x-s*EXPRESS_WHEEL.x,z-end,.045,EXPRESS_WHEEL.depthRadius*Math.sqrt(1-(vert/EXPRESS_WHEEL.radius)**2)))return true;
  }
  return false;
 }
 const facing=pose.physicalFacing??(pose.terminal&&pose.schedule?.direction<0?-1:1);
 const size=Math.hypot(pose.dx,pose.dz);if(!(size>0))return false;
 const nx=-pose.dx*facing/size,nz=-pose.dz*facing/size;
 const dx=p.x-pose.x,dz=p.z-pose.z,x=dx*nz-dz*nx,z=dx*nx+dz*nz,base=pose.y+BASE;
 for(let i=0;i<CARS;i++){
  const car=(i-(pose.terminal?1:0))*SPACING,l=z-car;
  for(const [w,d,low,high] of BODY)if(between(p,low,high,base)&&boxHit(p,x,l,w,d))return true;
  if(between(p,.67,.97,base))for(const s of [-1,1])for(let j=-1;j<=1;j++)if(boxHit(p,x-s*.37,l-j*.43,.0125,.15))return true;
  const wheelY=base+.19,vert=wheelY-clamp(wheelY,p.y,p.y+PLAYER_HEIGHT);
  if(Math.abs(vert)<.13)for(const s of [-1,1])for(const end of [-1,1])if(boxHit(p,x-s*.31,l-end*.50,.06,Math.sqrt(.13**2-vert**2)))return true;
  if(i<CARS-1&&between(p,.21,.33,base)&&boxHit(p,x,l-.85,.125,.10))return true;
 }
 return false;
}
function speedValid(a,b,seconds,rate=1){return b-a>0&&b-a<=(seconds*1.75+.035)*rate;}
export function railSweepImpact(previous,current,poseFor,seconds,rate=1){
 if(!(seconds>0&&seconds<=.25))return false;
 const travel=Math.hypot(current.x-previous.x,current.z-previous.z);
 if(travel>.75+seconds*11||Math.abs(current.y-previous.y)>1+seconds*12)return false;
 // Sample the actual path and clock, not a long segment between stale frames.
 const segments=Math.max(2,Math.ceil((travel+seconds*36*rate)/.075));
 for(let i=0;i<=segments;i++){
  const u=i/segments,p={x:mix(previous.x,current.x,u),y:mix(previous.y,current.y,u),z:mix(previous.z,current.z,u),radius:current.radius};
  if(railBodyOverlap(p,poseFor(u)))return true;
 }
 return false;
}
function playerBody(w,p){
 const x=p.x/w.tileSize,z=p.y/w.tileSize,radius=(p.radius??11)/w.tileSize;
 const y=p.climbY??p.swimY??(walkHeight(w,x,z)+(p.mount?.28:0)+(p.jumpHeight??0));
 return {x,y,z,radius};
}
export function tickRailImpact(g,now){
 const w=g.world,p=g.player;
 const saved=g.railImpactFrame;g.railImpactFrame=null;
 if(!w?.railway?.size||!p||g.scene!==w||p.mapId!=="outside"||p.devFlying||p.testFlight||g.railRide||g.dying||g.doorTravel||g.mobile?.menuOpen||g.paused?.()||!(p.stats?.health>0))return false;
 const wall=Date.now()/1000,clock=w.terminalOneClock,body=playerBody(w,p);
 g.railImpactFrame={world:w,now,wall,clock,body,revision:w.assetRevision};
 if(saved?.world!==w||saved.revision!==w.assetRevision)return false;
 const seconds=(now-saved.now)/1000;
 if(!(seconds>0&&seconds<=.25))return false;
 for(const train of liveTrains(w,wall)){
  if(train.waiting||Math.hypot(train.x-body.x,train.z-body.z)>(train.terminal?EXPRESS_HALF_LENGTH+.5:4.5)+seconds*36)continue;
  const start=train.terminal?saved.clock:saved.wall,end=train.terminal?clock:wall;
  const rate=1;
  if(!speedValid(start,end,seconds,rate))continue;
  const poseAt=t=>train.terminal?terminalOnePose(w,t,train.fleetIndex):serviceState(train.service,t);
  if(!railSweepImpact(saved.body,body,u=>poseAt(mix(start,end,u)),seconds,rate))continue;
  g.railImpactFrame=null;p.stats.health=0;g.notify("You were struck by a moving train.",true);g.defeated();return true;
 }
 return false;
}
