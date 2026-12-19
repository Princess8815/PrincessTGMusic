import {syncCentralTunnel} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {shaftAt,shaftOpening,SHAFT_DEPTH} from "./mine-shaft.js";
import {pitAt} from "./custom-mines.js";
import {portalMembershipAllowed} from "./house.js";
import {roomWaterHeight} from "./room-terrain.js";
import {swimmingUnlocked} from "./player-motion.js";
import {recoverySearch,recoveryTick,RECOVERY_COOLDOWN} from "./terrain-recovery.js";
import {syncMotionScene,advanceJump,landJump,spendSprint,SPRINT_MULTIPLIER,resetJump,beginFall,AIR_JUMP_TILES,advanceEssenceParkour} from "./player-motion.js";
import {groundHeight,walkHeight,slopeAt} from "./landscape-3d.js?v=station-approach-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1-normal-grade-1";
import {stairGrade} from "./building-access-3d.js";
import {slopeMotion,uphillAllowed} from "./slope-physics.js";
import {barrierBlocked} from "./landscape-assets.js";
import { centerOf,canOccupy,terrainAt,tileAt,movementTerrainSpeed } from "./world.js?v=reward-art-1-catalog-art-2-pc-art-3-rail-pass-1-clear-aisle-1-station-approach-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-normal-grade-1-ride-queues-1-axolotl-slidewheel-1";
import { createStats } from "./stats.js";
import {areaAccess} from "./expansion-areas.js";
import { createSkills } from "./skills.js";
export const MOVE_KEYS = new Set(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"]);
export function createPlayer(world) {
  const player={...centerOf(world,world.spawn), elevation:0, radius:11, speed:170, facing:"down", moving:false, walkTime:0, stats:createStats(), combatStyle:"attack", skills:createSkills(world.skillSettings)};player.stats.health=player.stats.maxHealth=player.skills.health.level;return player;
}
export function movePlayer(player,world,keys,dt) {
  if(world.parkourSurfaceAt&&player.jumpActive&&player.jumpGround<(world.parkourFallY??-5)+1)keys=new Set();
  const has=(a,b)=>keys.has(a)||keys.has(b);
  let dx=Number(has("d","arrowright"))-Number(has("a","arrowleft"));
  let dy=Number(has("s","arrowdown"))-Number(has("w","arrowup"));
  const touch=keys.touchVector;if(touch){dx=touch.x;dy=touch.y;}
  const t=world.tileSize,outdoor=world.id==="outside"&&!!world.elevationAt,ground=(x,y)=>walkHeight(world,x,y),height=(x,y)=>world.elevationAt?.(Math.floor(x/t),Math.floor(y/t))??world.elevation??0;
  player.elevation=height(player.x,player.y);player.moving=false;player.sliding=false;player.sprinting=false;syncMotionScene(player,world);
  let route=player.recoveryRoute; if(route?.scene!==world||player.jumpActive){player.recoveryRoute=null;route=null;}if(route){while(route.points.length&&Math.hypot(route.points[0].x-player.x,route.points[0].y-player.y)<2)route.points.shift();if(!route.points.length){player.recoveryRoute=null;route=null;}else{dx=route.points[0].x-player.x;dy=route.points[0].y-player.y;}}
  const canSwim=!!world.roomTerrain&&swimmingUnlocked(player)&&!player.mount;const inPool=canSwim&&roomWaterHeight(world,player.x/t,player.y/t)!==null;
  const length=Math.hypot(dx,dy);if(length){dx/=length;dy/=length;if(Math.abs(dx)>Math.abs(dy))player.facing=dx>0?"right":"left";else player.facing=dy>0?"down":"up";}
  const stairAt=(x,y)=>outdoor?stairGrade(world,x/t,y/t,(a,b)=>groundHeight(world,a,b)):null;
  const stair=stairAt(player.x,player.y),gradient=outdoor?slopeAt(ground,player.x/t,player.y/t):null;
  // A built stair flight has discrete treads, not the traction of a cliff.
  const stairGradient=stair!==null&&stair>.58?{dx:0,dz:-.58,grade:.58}:gradient;
  const motion=outdoor&&!player.jumpActive?slopeMotion(stairGradient,dx,dy):{dx,dy,sliding:false};player.sliding=motion.sliding;
  const sprint=!inPool&&!route&&keys.has("sprint")&&length>0&&!motion.sliding&&!player.mount&&!player.jumpActive&&player.stats.stamina>0;
  const distance=(sprint||world.essenceTrialHub&&player.jumpActive&&player.trialSprintLaunch?SPRINT_MULTIPLIER:1)*player.speed*(touch&&!route?Math.min(1,Math.hypot(touch.x,touch.y))*touch.speed:1)*(player.specialStatus?.slow ? .55 : 1)*(player.mount?(player.mount.speed??165)/100:1)*Math.max(player.jumpActive?1:motion.sliding?.65:0,inPool?.55:world.deepMineFloor&&tileAt(world,player.x,player.y)==="W"?1:movementTerrainSpeed(world,player.x,player.y))*Math.min(dt,.05);
  const inputX=dx,inputY=dy,stairSpeed=stair!==null?Math.min(distance,.14*t/Math.max(.58,stair)):motion.sliding?Math.min(distance,.12*t):distance,travel=route?Math.min(stairSpeed,length/Math.max(1,Math.hypot(motion.dx,motion.dy))):stairSpeed;dx=motion.dx*travel;dy=motion.dy*travel;
  const oldX=player.x,oldY=player.y,oldGround=ground(oldX/t,oldY/t),wasValid=areaAccess(world,player,oldX,oldY,player.radius)&&canOccupy(world,oldX,oldY,player.radius,{terrainSlopes:outdoor});
  const waterAt=(x,y)=>world.deepMineFloor?tileAt(world,x,y)==="W"||world.waterModel?.sample(x/t,y/t)?.edge>=.05:[-player.radius,player.radius].some(a=>[-player.radius,player.radius].some(b=>tileAt(world,x+a,y+b)==="W"));
  const poolOverlap=(x,y)=>canSwim&&[-player.radius,player.radius].some(dx=>[-player.radius,player.radius].some(dy=>roomWaterHeight(world,(x+dx)/t,(y+dy)/t)!==null));
  const launch=world.airSanctuary&&player.jumpActive?player.airJumpOrigin:null;
  const withinRockAltitude=(x,y)=>{
   if(!world.parkourSurfaceAt)return true;
   const yTop=world.parkourSurfaceAt(x/t,y/t);
   return yTop===null||yTop<=(player.jumpActive?player.jumpGround:oldGround)+1e-7;
  };
  const jumpIntoShaft=(x,y)=>{const q=shaftAt(world,x/t,y/t)??world.portals?.find(p=>p.devShaft&&Math.abs(x/t-p.x-.5)<.72&&Math.abs(y/t-p.y-.5)<.72);return q&&portalMembershipAllowed(world,player,q)?q:null;};
  const mayEnterPit=(x,y)=>{const pit=pitAt(world,x/t,y/t);return !pit?.paidRequired||player.paidMembership===true||pitAt(world,oldX/t,oldY/t)===pit;};
  const allowed=(x,y)=>withinRockAltitude(x,y)&&(!launch||Math.hypot(x-launch.x,y-launch.y)<=AIR_JUMP_TILES*t)&&(!player.jumpActive||mayEnterPit(x,y))&&(!player.shaftFall||shaftOpening(player.shaftFall,x/t,y/t))&&areaAccess(world,player,x,y,player.radius)&&canOccupy(world,x,y,player.radius,{allowWater:!!world.deepMineFloor||!!player.jumpActive||poolOverlap(x,y),fromX:player.x,fromY:player.y,terrainSlopes:outdoor,allowPitDrop:player.jumpActive&&!player.terrainHazard,allowShaftDrop:player.jumpActive&&!!jumpIntoShaft(x,y)})&&(!inPool||(roomWaterHeight(world,x/t,y/t)??ground(x/t,y/t))-(roomWaterHeight(world,player.x/t,player.y/t)??0)<.35)&&(!(outdoor||world.customMineFloor)||canSwim&&(inPool||roomWaterHeight(world,x/t,y/t)!==null)||uphillAllowed(ground,player.x,player.y,x,y,t)||(stair!==null&&stairAt(x,y)!==null&&ground(x/t,y/t)-ground(player.x/t,player.y/t)<=Math.hypot(x-player.x,y-player.y)/t*(stair+.12))||player.jumpActive&&ground(x/t,y/t)<=player.jumpGround+.08);
  // Prefer the complete downhill vector, then slide along solid obstacles.
  if((dx||dy)&&allowed(player.x+dx,player.y+dy)){player.x+=dx;player.y+=dy;}else{if(dx&&allowed(player.x+dx,player.y))player.x+=dx;if(dy&&allowed(player.x,player.y+dy))player.y+=dy;}
  if(outdoor&&motion.sliding&&player.x===oldX&&player.y===oldY&&length){const gradient=slopeAt(ground,oldX/t,oldY/t),rise=inputX*gradient.dx+inputY*gradient.dz;if(rise<=.05){const sx=inputX*travel*.55,sy=inputY*travel*.55;if((sx||sy)&&allowed(oldX+sx,oldY+sy)){player.x=oldX+sx;player.y=oldY+sy;}}}
  syncCentralTunnel(world,player,oldX,oldY);
  player.moving=player.x!==oldX||player.y!==oldY;
  if(world.deepMineFloor&&!player.jumpActive&&!player.testFlight&&waterAt(player.x,player.y)){const safe=player.deepDryAnchor?.scene===world?player.deepDryAnchor.point:{x:oldX,y:oldY};beginFall(player,world,oldGround);player.jumpSafe=safe;}else if(world.deepMineFloor&&!player.jumpActive&&!waterAt(player.x,player.y)&&canOccupy(world,player.x,player.y,player.radius))player.deepDryAnchor={scene:world,point:{x:player.x,y:player.y}};
  if(outdoor&&!player.jumpActive&&!player.terrainHazard&&!motion.sliding&&wasValid&&player.moving&&gradient.grade<.55)player.recoveryAnchor={scene:world,point:{x:oldX,y:oldY}};
  if(outdoor&&!player.jumpActive&&player.moving){
   const drop=oldGround-ground(player.x/t,player.y/t);
   const expected=Math.max(0,-(gradient.dx*(player.x-oldX)+gradient.dz*(player.y-oldY))/t);
   // Walking down continuous terrain follows the ground; only an abrupt
   // drop starts gravity. Avoid repeated fall/land cycles on a smooth slide.
   if(drop>.23&&drop>expected+.18)beginFall(player,world,oldGround);
  }player.elevation=height(player.x,player.y);if(player.moving){player.sprinting=sprint;if(sprint)spendSprint(player,Math.min(dt,.05));player.walkTime+=dt*(sprint?1.55:1);}if(world.parkourSupports)advanceEssenceParkour(player,world,Math.min(dt,.05),ground(player.x/t,player.y/t),oldGround);else if(player.jumpActive){
  const x=player.x/t,z=player.y/t,groundY=ground(x,z),water=waterAt(player.x,player.y);
  const portal=jumpIntoShaft(player.x,player.y);
  if(portal&&shaftOpening(portal,x,z))player.shaftFall=portal;
  if(!player.shaftFall&&!water&&canOccupy(world,player.x,player.y,player.radius,{terrainSlopes:outdoor}))player.jumpSafe={x:player.x,y:player.y};
  const roomWater=roomWaterHeight(world,x,z),sample=water?world.waterModel?.sample(x,z):null,surface=water?world.waterSurfaceRaw?.(x-.5,z-.5):null;
  const waterY=roomWater??(sample?.edge>=0?sample.height:Number.isFinite(surface)?surface*.44:null);
  const shaft=player.shaftFall,landing=shaft?ground(shaft.x+.5,shaft.y+.5)-SHAFT_DEPTH:Number.isFinite(waterY)?Math.max(groundY,waterY):groundY;
  if(advanceJump(player,Math.min(dt,.05),landing)){
   const shore=player.jumpSafe,depth=water?Math.max(.12,roomWater!==null?roomWater-groundY:(sample?.depth??(waterY-groundY))||0):0;
   landJump(player,water&&!(canSwim&&roomWater!==null),{waterDepth:depth});
   if(shaft)player.shaftLanding={portal:shaft,safe:shore};
   else if(!water&&!canOccupy(world,player.x,player.y,player.radius,{terrainSlopes:outdoor})){
    const pit=pitAt(world,x,z),footing=pit?[.25,.5,.75,1].map(f=>({x:(x+(pit.x+pit.w/2-x)*f)*t,y:(z+(pit.y+pit.h/2-z)*f)*t})).find(q=>areaAccess(world,player,q.x,q.y,player.radius)&&canOccupy(world,q.x,q.y,player.radius,{terrainSlopes:outdoor})):null;
    if(footing??shore)Object.assign(player,footing??shore);
   }
   player.elevation=height(player.x,player.y);
  }else if(shaft)player.jumpHeight=player.jumpGround-groundY;
 }const swimSurface=canSwim&&!player.jumpActive?roomWaterHeight(world,player.x/t,player.y/t):null;player.swimY=swimSurface===null?null:Math.max(swimSurface-.42,(player.swimY??swimSurface-.42)-Math.min(dt,.05)*4);player.motionX=player.x;player.motionY=player.y;
  const invalid=!areaAccess(world,player,player.x,player.y,player.radius)||!canOccupy(world,player.x,player.y,player.radius,{terrainSlopes:outdoor});
  if(outdoor&&player.sliding)player.terrainHazard=true;
  if(player.moving&&!player.jumpActive&&!player.sliding&&!invalid&&slopeAt(ground,player.x/t,player.y/t).grade<.55&&!route)player.terrainHazard=false;
  // Tiny back-and-forth motions against a bank do not count as escaping.
  const tracking=outdoor&&!player.jumpActive&&(player.sliding||player.terrainHazard||route||invalid);
  let progress=player.moving;
  if(tracking){
   const p=player.recoveryProgress;
   if(p?.scene!==world)player.recoveryProgress={scene:world,x:oldX,y:oldY};
   const q=player.recoveryProgress;
   progress=Math.hypot(player.x-q.x,player.y-q.y)>=t*.22;
   if(progress){q.x=player.x;q.y=player.y;}
  }else player.recoveryProgress=null;
  player.needsRecovery=outdoor&&recoveryTick(player,Math.min(dt,.05),length>0||player.sliding||player.terrainHazard,invalid,progress);
  if(player.needsRecovery&&route){player.recoveryRoute=null;player.terrainHazard=true;}
}
export function recoverTerrainPlayer(player,world,now){
 if(world.id!=="outside"||player.jumpActive||player.mount||now<(player.recoveryAfter??0))return {status:"unavailable"};
 player.recoveryAfter=now+RECOVERY_COOLDOWN*1000;player.trappedTime=0;
 const t=world.tileSize,origin={x:player.x,y:player.y},ground=(x,y)=>walkHeight(world,x/t,y/t);
 const access=(x,y)=>areaAccess(world,player,x,y,player.radius)&&[-player.radius,player.radius].every(a=>[-player.radius,player.radius].every(b=>!world.accessTile||world.accessTile(Math.floor((x+a)/t),Math.floor((y+b)/t),player)));
 const occupy=(x,y)=>access(x,y)&&canOccupy(world,x,y,player.radius,{terrainSlopes:true});

 const originTile=[Math.floor(origin.x/t),Math.floor(origin.y/t)];
 const originalWater=new Set();for(const a of [-player.radius,player.radius])for(const b of [-player.radius,player.radius]){const tx=Math.floor((origin.x+a)/t),ty=Math.floor((origin.y+b)/t);if(tileAt(world,origin.x+a,origin.y+b)==="W")originalWater.add(tx+","+ty);}
 const barrier=(x,y,leave=false)=>{if(!access(x,y)||barrierBlocked(world,x/t,y/t,player.radius/t,player))return true;for(const a of [-player.radius,player.radius])for(const b of [-player.radius,player.radius]){const tx=Math.floor((x+a)/t),ty=Math.floor((y+b)/t),tile=tileAt(world,x+a,y+b);if(tile==="W"&&leave&&originalWater.has(tx+","+ty))continue;if(["W","|","!","#","H","F","J","b","?"].includes(tile))return true;if(world.buildings?.some(o=>tx>=o.x&&ty>=o.y&&tx<o.x+(o.width??1)&&ty<o.y+(o.height??1)))return true;if(world.estateObjects?.some(o=>tx>=o.x&&ty>=o.y&&tx<o.x+(o.w??1)&&ty<o.y+(o.h??1)))return true;if(terrainAt(world,x+a,y+b).solid&&tile!=="^"&&!terrainAt(world,x+a,y+b).treeType&&!terrainAt(world,x+a,y+b).rockType&&(tx!==originTile[0]||ty!==originTile[1]))return true;}return false;};
 const ox=origin.x/t,oz=origin.y/t,lake=world.reservoir,bankRescue=!!lake&&(!!lake.sample(ox,oz)||lake.affectsTerrain(ox,oz));
 const leaveBarrier=(x,y)=>barrier(x,y,true)||!canOccupy(world,x,y,player.radius,{allowWater:true,terrainSlopes:true});
 const gradient=(x,y)=>slopeAt((a,b)=>walkHeight(world,a,b),x/t,y/t);
 const stable=bankRescue?(x,y)=>{
  // A safe foothold must have a usable dry footprint and an open shoulder,
  // not merely a low gradient at the exact center of a tiny ledge.
  const here=world.waterModel?.sample(x/t,y/t);
  if(here?.edge>=0&&here.height>ground(x,y)+.02&&tileAt(world,x,y)!=="B")return false;
  let exits=0,axisX=false,axisY=false;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const a=x+dx*t*.38,b=y+dy*t*.38;
   if(!occupy(a,b)||barrier(a,b)||gradient(a,b).grade>=.85)continue;
   const s=world.waterModel?.sample(a/t,b/t);
   if(s?.edge>=0&&s.height>ground(a,b)+.02&&tileAt(world,a,b)!=="B")continue;
   exits++;axisX||=dx!==0;axisY||=dy!==0;
  }
  return exits>=2&&axisX&&axisY;
 }:null;
 const result=recoverySearch(origin,{tileSize:t,occupy,bankRescue,leaveBarrier,stable,grade:(x,y)=>gradient(x,y).grade,height:ground,barrier,gradient,prior:player.recoveryAnchor?.scene===world?player.recoveryAnchor.point:null});
 if(result.status==="walkable"){player.terrainHazard=bankRescue;if(result.route?.length)player.recoveryRoute={scene:world,points:result.route};player.recoveryProgress=null;}
 if(result.status==="recovered"){Object.assign(player,result.point);resetJump(player);player.recoveryAnchor=null;player.recoveryRoute=null;player.recoveryProgress=null;player.terrainHazard=false;player.needsRecovery=false;player.moving=false;player.sliding=false;player.motionX=player.x;player.motionY=player.y;}
 return result;
}
