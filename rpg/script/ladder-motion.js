import {ESCAPE_LADDERS,escapeLadderProfile,isMineLadderPortal,nearMineLadderEnd,nearMineLadderPortal,mineLadderPortalReach,MINE_LADDER_REACH} from "./escape-ladders.js";
import {walkHeight,slopeAt} from "./landscape-3d.js";
import {canOccupy,tileAt} from "./world.js";
import {areaAccess} from "./expansion-areas.js";
import {minePortalAllowed,pitLadderGeometry} from "./custom-mines.js";
import {SHAFT_DEPTH,shaftDirection} from "./mine-shaft.js";
import {portalMembershipAllowed,sceneFor,moveThroughPortal} from "./house.js";
import {swimmingUnlocked,resetJump} from "./player-motion.js";
import {roomWaterHeight} from "./room-terrain.js";
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const position=(w,p)=>({x:p.x/w.tileSize,z:p.y/w.tileSize,y:p.climbY??p.swimY??walkHeight(w,p.x/w.tileSize,p.y/w.tileSize)});
const ground=(w,x,z)=>walkHeight(w,x,z);
const access=(w,p,x,z)=>areaAccess(w,p,x*w.tileSize,z*w.tileSize,p.radius)&&(!w.accessTile||w.accessTile(Math.floor(x),Math.floor(z),p));
const safe=(w,p,x,z,wet=false)=>access(w,p,x,z)&&canOccupy(w,x*w.tileSize,z*w.tileSize,p.radius,{allowWater:wet,terrainSlopes:w.id==="outside"})&&(wet||tileAt(w,x*w.tileSize,z*w.tileSize)!=="W");
const facing=(dx,dz)=>Math.abs(dx)>Math.abs(dz)?dx>0?"right":"left":dz>0?"down":"up";
export const isClimbPortal=isMineLadderPortal;
export function inputVector(keys){if(keys.touchVector)return {x:keys.touchVector.x,z:keys.touchVector.y};return {x:Number(keys.has("d")||keys.has("arrowright"))-Number(keys.has("a")||keys.has("arrowleft")),z:Number(keys.has("s")||keys.has("arrowdown"))-Number(keys.has("w")||keys.has("arrowup"))};}
export function climbAxis(keys){if(keys.has("climb-input")||keys.has("climb-up")||keys.has("climb-down"))return Number(keys.has("climb-up"))-Number(keys.has("climb-down"));return -inputVector(keys).z;}
export function pathLength(points){let length=0;const lengths=[0];for(let i=1;i<points.length;i++){length+=distance(points[i-1],points[i]);lengths.push(length);}return {points,lengths,length};}
export function climbPoint(path,value){
 const d=clamp(value,0,path.length);let i=1;while(i<path.lengths.length-1&&path.lengths[i]<d)i++;
 const a=path.points[i-1],b=path.points[i],t=path.lengths[i]===path.lengths[i-1]?1:(d-path.lengths[i-1])/(path.lengths[i]-path.lengths[i-1]);return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
}
function approach(p,x,z,v,range=.85){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);return d<=range&&(d<.12||dx*v.x+dz*v.z>.18*d*Math.hypot(v.x,v.z));}
function roomLadderPath(w,p,l,down){
 const low={x:l.bottomX,z:l.bottomZ,y:roomWaterHeight(w,l.bottomX,l.bottomZ)-.42},top={x:l.landingX,z:l.landingZ,y:ground(w,l.landingX,l.landingZ)};
 if(!swimmingUnlocked(p)||!safe(w,p,low.x,low.z,true)||!safe(w,p,top.x,top.z))return null;
 const foot={x:l.topX-(l.topX-l.x)*.50,z:l.topZ-(l.topZ-l.z)*.50,y:low.y},crest={...foot,y:top.y+.07};
 return {points:[low,foot,crest,top],down,face:facing(l.topX-l.x,l.topZ-l.z)};
}
function cliffPath(w,p,l,down){
 const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz);if(len<.01)return null;
 const a={x:l.bottomX??l.x-dx/len*.32,z:l.bottomZ??l.z-dz/len*.32},b={x:l.landingX,z:l.landingZ};
 if(!safe(w,p,a.x,a.z)||!safe(w,p,b.x,b.z)||slopeAt((x,z)=>ground(w,x,z),a.x,a.z).grade>.65||slopeAt((x,z)=>ground(w,x,z),b.x,b.z).grade>.65)return null;
 const profile=escapeLadderProfile(l,(x,z)=>ground(w,x,z)),middle=profile.knots.map(k=>profile.point(k.t));
 const points=[{...a,y:ground(w,a.x,a.z)},...middle,{...b,y:ground(w,b.x,b.z)}];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(distance(a,b)/.12));for(let j=0;j<=n;j++){const f=j/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;if(!access(w,p,x,z)||tileAt(w,x*w.tileSize,z*w.tileSize)==="W")return null;}}
 return {points,down,face:facing(dx,dz)};
}
function ladderCandidate(g,v,forced,manual=false){
 const w=g.scene,p=g.player,a=position(w,p),rows=[...(w.poolLadders??[]),...(w.id==="outside"?(w.escapeLadders??ESCAPE_LADDERS):[])];
 for(const l of rows){if(forced&&l!==forced)continue;
  const dx=l.topX-l.x,dz=l.topZ-l.z,len=Math.hypot(dx,dz);if(len<.01)continue;
  const topDist=Math.hypot(a.x-l.landingX,a.z-l.landingZ),lowDist=Math.hypot(a.x-l.x,a.z-l.z);
  const mineEnd=l.mineLadder?nearMineLadderEnd(l,a.x,a.z):null;
  if(l.mineLadder&&!mineEnd)continue;
  const down=l.mineLadder?mineEnd==="top":topDist<lowDist&&topDist<1.05;
  if(l.water&&!swimmingUnlocked(p))continue;
  if(!forced&&!manual&&!approach(a,down?l.topX:l.x,down?l.topZ:l.z,v,l.mineLadder?MINE_LADDER_REACH:down?1.15:Math.min(1.0,l.range??1)))continue;
  if(manual&&!l.mineLadder&&Math.min(topDist,lowDist)>1.02)continue;
  if(!forced&&!manual&&!down&&v.x*dx+v.z*dz<-.01)continue;
  if(l.water&&!down&&roomWaterHeight(w,a.x,a.z)===null)continue;
  const route=l.water?roomLadderPath(w,p,l,down):cliffPath(w,p,l,down);if(route)return route;
 }
 return null;
}
function portalCandidate(g,v,forced,manual=false){
 const w=g.scene,p=g.player,a=position(w,p);
 for(const portal of w.portals??[]){
  if(!isClimbPortal(portal)||forced&&portal!==forced||!minePortalAllowed(w,p,portal)||!portalMembershipAllowed(g.world,p,portal))continue;
  const x=portal.x+.5,z=portal.y+.5;if(!nearMineLadderPortal(w,p,portal)||!forced&&!manual&&!approach(a,x,z,v,mineLadderPortalReach(portal)))continue;
  const dest=sceneFor(g.world,portal.target),arrival=portal.arrival??(dest===g.world?g.world.returnPoints?.[p.mapId]:dest.spawn);if(!arrival||!safe(dest,p,arrival.x+.5,arrival.y+.5))continue;
  const down=portal.devShaft||portal.customPitSide==="surface"||/down/i.test(portal.label??"");
  const finish={x:arrival.x+.5,z:arrival.y+.5};
  if(portal.devPitLadder){
   const mine=w.customMines?.get(portal.customMine);if(!mine)continue;
   const l=pitLadderGeometry(mine),lip=ground(w,l.rim.x+.5,l.rim.y+.5),line={x:l.bodyX,z:l.bodyZ};
   const bottom={...line,y:l.bottom},crest={...line,y:lip+.10},rim={x:l.rim.x+.5,z:l.rim.y+.5,y:lip};
   return {points:[bottom,crest,rim],anchor:down?1:0,down,face:facing(-l.dx,-l.dz),portal,finish,dest};
  }
  if(portal.devShaft){
   const [dx,dz]=shaftDirection(portal.devRotation),base=ground(w,x,z),line={x:x+dx*.11,z:z+dz*.11};
   const top={...line,y:base+.05},low={...line,y:base-SHAFT_DEPTH},rim={x:x+dx*.76,z:z+dz*.76,y:ground(w,x+dx*.76,z+dz*.76)};
   return {points:[low,top,rim],anchor:1,down:true,face:facing(-dx,-dz),portal,finish,dest};
  }
  // Underground exit rungs are on the north side of the avatar.
  const line={x,z:z+.27},base=ground(w,x,z),low={...line,y:base},high={...line,y:base+2.5};
  return {points:[low,high],anchor:down?1:0,down,face:"up",portal,finish,dest};
 }
 return null;
}
function attach(g,r,keys){
 const p=g.player,w=g.scene,path=pathLength(r.points);if(path.length<.02)return false;
 const progress=r.anchor==null?(r.down?path.length:0):path.lengths[r.anchor],q=climbPoint(path,progress);
 g.workQueue?.cancel("");g.combat?.stop();resetJump(p);p.recoveryRoute=null;p.recoveryAnchor=null;p.recoveryProgress=null;p.terrainHazard=false;p.needsRecovery=false;p.trappedTime=0;p.swimY=null;
 p.attackAnim=null;p.gatherAnim=null;p.bowDraw=null;p.sliding=false;p.sprinting=false;
 p.climb={scene:w,mapId:p.mapId,path,progress,phase:0,face:r.face,down:r.down,entryAxis:climbAxis(keys),entryHeld:true,portal:r.portal,dest:r.dest,finish:r.finish};
 p.x=q.x*w.tileSize;p.y=q.z*w.tileSize;p.climbY=q.y;p.facing=r.face;p.moving=false;p.motionX=p.x;p.motionY=p.y;
 if(g.renderer?.firstPersonActive){g.renderer.yaw=({up:0,down:Math.PI,left:-Math.PI/2,right:Math.PI/2})[r.face];g.renderer.pitch=0;}
 return true;
}
export function cancelClimb(p){p.climb=null;p.climbY=null;p.swimY=null;}
export function climbNearby(g){const w=g.scene,p=g.player,a=position(w,p);return (w.poolLadders??[]).some(l=>Math.min(Math.hypot(a.x-l.x,a.z-l.z),Math.hypot(a.x-l.landingX,a.z-l.landingZ))<1.05)||w.id==="outside"&&(w.escapeLadders??ESCAPE_LADDERS).some(l=>l.mineLadder?nearMineLadderEnd(l,a.x,a.z):Math.min(Math.hypot(a.x-l.x,a.z-l.z),Math.hypot(a.x-l.landingX,a.z-l.landingZ))<1.15)||(w.portals??[]).some(q=>isClimbPortal(q)&&minePortalAllowed(w,p,q)&&portalMembershipAllowed(g.world,p,q)&&nearMineLadderPortal(w,p,q));}
export function beginClimb(g,keys,forced=null,manual=false){
 const p=g.player,w=g.scene;if(p.climb||p.mount||p.jumpActive||p.devEditing||g.combat?.hostile()||g.dying||p.climbCooldown>0)return false;
 const v=inputVector(keys);if(!forced&&!manual&&!Math.hypot(v.x,v.z))return false;
 const r=forced&&isClimbPortal(forced)?portalCandidate(g,v,forced,manual):ladderCandidate(g,v,forced,manual)||(!forced?portalCandidate(g,v,null,manual):null);return r?attach(g,r,keys):false;
}
export const interactClimb=g=>beginClimb(g,new Set(),null,true);
export function finishShaftDrop(g,landing){
 const p=g.player,w=g.scene,q=landing.portal,dest=sceneFor(g.world,q.target),arrival=q.arrival??dest?.spawn;
 if(!w.portals?.includes(q)||!arrival||!portalMembershipAllowed(g.world,p,q)||!safe(dest,p,arrival.x+.5,arrival.y+.5)){if(landing.safe)Object.assign(p,landing.safe);return false;}
 g.workQueue?.cancel("");g.combat?.stop();const next=moveThroughPortal(g.world,p,q);if(g.location)g.location.textContent=next.name;
 p.climbCooldown=.65;p.terrainHazard=false;return true;
}
export function tickClimb(g,keys,dt){
 const p=g.player,w=g.scene;p.climbCooldown=Math.max(0,(p.climbCooldown??0)-dt);
 if(p.climb&&(p.climb.scene!==w||p.climb.mapId!==p.mapId)){cancelClimb(p);return false;}
 if(!p.climb&&!beginClimb(g,keys))return false;
 const c=p.climb,axis=climbAxis(keys),v=inputVector(keys),hasMove=Math.hypot(v.x,v.z)>0||axis!==0;
 if(!hasMove)c.entryHeld=false;
 const direction=c.entryHeld&&(axis===c.entryAxis||axis===0)&&hasMove?(c.down?-1:1):axis;
 const old=c.progress;c.progress=clamp(old+direction*1.12*Math.min(.05,dt),0,c.path.length);
 const q=climbPoint(c.path,c.progress),t=w.tileSize;p.x=q.x*t;p.y=q.z*t;p.climbY=q.y;p.facing=c.face;p.moving=c.progress!==old;p.sprinting=false;p.sliding=false;p.walkTime+=p.moving?dt:0;c.phase+=(c.progress-old)*12;p.motionX=p.x;p.motionY=p.y;
 // Finish only at an endpoint after actual movement. Reversing off the
 // original end is allowed and never changes the map.
 if(p.moving&&(c.progress===0||c.progress===c.path.length)){
  const traversed=c.down?c.progress===0:c.progress===c.path.length;
  if(c.portal&&traversed){const valid=portalMembershipAllowed(g.world,p,c.portal)&&safe(c.dest,p,c.finish.x,c.finish.z);if(valid){const dest=moveThroughPortal(g.world,p,{...c.portal,arrival:{x:c.finish.x-.5,y:c.finish.z-.5}});if(g.location)g.location.textContent=dest.name;}else{const a=c.path.points[c.down?c.path.points.length-1:0];p.x=a.x*t;p.y=a.z*t;g.notify?.("Ladder landing blocked.");}}
  cancelClimb(p);const actual=g.scene,wet=roomWaterHeight(actual,p.x/actual.tileSize,p.y/actual.tileSize);if(wet!==null&&swimmingUnlocked(p))p.swimY=wet-.42;p.climbCooldown=.65;p.moving=false;p.needsRecovery=false;p.motionX=p.x;p.motionY=p.y;
 }
 return true;
}
