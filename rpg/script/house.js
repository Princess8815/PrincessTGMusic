import {secretSkillingAllowed} from "./secret-skilling.js";
import {altarLocatorRequirement} from "./arcane-catalog.js";
import {buildingFrame} from "./asset-rotation.js";
import {minePortalAllowed} from "./custom-mines.js";
import {doorBuilding,buildingDoorApproach} from "./building-access-3d.js";
import {isMineLadderPortal,nearMineLadderPortal} from "./escape-ladders.js";
import {forwardDot,interactionScore} from "./interaction-reach.js";
// Separate interior map; doors transfer the same player, never create a new one.
export function createHouse(def,world){
  if(def.width!==10||def.height!==10||def.tiles.length!==10||def.tiles.some(row=>row.length!==10))throw Error("Invalid house dimensions");
  if(def.tileSize!==world.tileSize)throw Error("House tile size mismatch");
  return {...def,items:world.items,objects:(def.objects??[]).map(o=>({...o,collected:false})),buildings:[],trees:new Map(),treeByTile:{},rocks:new Map(),rockByTile:{},regions:[{name:def.name,startY:0,endY:def.height}]};
}
export function sceneFor(world,id){return world.interiors&&Object.hasOwn(world.interiors,id)?world.interiors[id]:world;}
export function validMapId(world,id){return sceneFor(world,id)===world?"outside":id;}
export function portalNear(scene,player){
  let nearest=null,distance=Infinity;
  for(const portal of scene.portals??[]){
    if(!minePortalAllowed(scene,player,portal))continue;
    const ladder=isMineLadderPortal(portal);if(ladder&&!nearMineLadderPortal(scene,player,portal))continue;
    const b=doorBuilding(scene,portal),t=scene.tileSize;
    const wall=portal.devWall;
    const approach=b?buildingDoorApproach(b,player.x/t,player.y/t):null;
    const x=approach?approach.point[0]*t:(portal.x+.5+(wall?wall.dx*Math.max(0,wall.d-.65):0))*t,y=approach?approach.point[1]*t:(portal.y+.5+(wall?wall.dz*Math.max(0,wall.d-.65):0))*t;
    // Doors are reached from their front, not through a side or rear wall.
    if(approach&&!approach.allowed)continue;
    const d=ladder?Math.hypot(x-player.x,y-player.y)+(1-forwardDot(player,x,y))*4:interactionScore(player,x,y,b?t*1.05:wall?t*1.35:t*.95,t*.15);
    if(d<distance){nearest=portal;distance=d;}
  }
  return nearest;
}
export function portalMembershipAllowed(world,player,portal){
 const minimum=world.interiors?.[portal.target]?.minimumTier??portal.minimumTier;
 if(minimum&&!secretSkillingAllowed(player,minimum))return false;
 return player.paidMembership===true||!(portal.paidRequired===true||world.interiors?.[portal.target]?.paidRequired===true);
}
export function moveThroughPortal(world,player,portal,{developer=false,inventory}={}){
  if((portal.minimumTier||world.interiors?.[portal.target]?.minimumTier)&&!portalMembershipAllowed(world,player,portal))return sceneFor(world,player.mapId);
  if(!(developer&&player.devEditing===true)&&(!portalMembershipAllowed(world,player,portal)||altarLocatorRequirement(portal,inventory)))return sceneFor(world,player.mapId);
  const destination=sceneFor(world,portal.target);
  const entering=destination!==world;
  const spawn=portal.arrival??(player.mapId==="rat-cellar"&&portal.target==="townhall"?{x:8,y:3}:entering?destination.spawn:world.returnPoints?.[player.mapId]??world.houseReturn);
  player.mapId=entering?destination.id:"outside";
  player.x=(spawn.x+.5)*destination.tileSize;
  player.y=(spawn.y+.5)*destination.tileSize;
  player.facing=entering?"up":"down";
  player.moving=false;player.recoveryRoute=null;player.recoveryAnchor=null;player.needsRecovery=false;player.jumpHeight=0;
  return destination;
}

// Completed estate doorways transfer only when movement enters the doorway tile.
// Merely standing nearby, looking at it, or loading a save cannot trigger a transfer.
export function walkedEstatePortal(scene,player,previousX,previousY){
  if(!player.moving||player.mount||!(scene.id==="house"||scene.id?.startsWith("estate-")))return null;
  const t=scene.tileSize,x=Math.floor(player.x/t),y=Math.floor(player.y/t);
  if(x===Math.floor(previousX/t)&&y===Math.floor(previousY/t))return null;
  const dx=player.x-previousX,dy=player.y-previousY;
  return (scene.portals??[]).find(p=>p.estatePortal===true&&p.x===x&&p.y===y&&scene.tiles?.[y]?.[x]==="D"&&
    (y===0?dy<0:y===scene.height-1?dy>0:x===0?dx<0:x===scene.width-1?dx>0:false))??null;
}
export function estatePortalArrival(world,scene,portal,canOccupy){
  const destination=world.interiors?.[portal.target],a=portal.arrival;
  if(!destination||!a||!(destination.id==="house"||destination.id?.startsWith("estate-")))return null;
  const t=destination.tileSize,radius=11;
  const clear=(x,y)=>destination.tiles?.[y]?.[x]==="."&&!(destination.portals??[]).some(p=>p.x===x&&p.y===y)&&canOccupy(destination,(x+.5)*t,(y+.5)*t,radius);
  if(clear(a.x,a.y))return a;
  // Old saves may already contain furniture at the arrival tile. Use a nearby free floor tile.
  for(let n=1;n<=3;n++)for(let dy=-n;dy<=n;dy++)for(let dx=-n;dx<=n;dx++)if(Math.abs(dx)+Math.abs(dy)===n&&clear(a.x+dx,a.y+dy))return {x:a.x+dx,y:a.y+dy};
  return null;
}

 // Ordinary building and room doors, not ladders, stairs or dungeon mechanisms.
export function isTravelDoor(scene,p,world){
 if(!p||p.secretSkilling||p.themeParkGate||p.arcaneAltar||p.roomStair||p.deepGate||p.deepDecision||p.devShaft||p.devShaftExit||p.devPitLadder||p.devMountainMine||p.devWall||p.batCaveMouth||p.caveExit)return false;
 if(p.roomDoor||p.estatePortal)return true;
 if(scene.dungeon||scene.mine||world.interiors?.[p.target]?.dungeon||world.interiors?.[p.target]?.mine)return false;
 return p.target==="outside"||!!doorBuilding(scene,p)||scene.tiles?.[Math.floor(p.y)]?.[Math.floor(p.x)]==="D"||(scene.id==="outside"&&!!world.interiors?.[p.target]?.portals?.some(q=>q.target==="outside"&&!q.roomStair&&!q.devShaftExit));
}
// One coordinate frame for the door panel, travel and the neighboring view.
export function travelDoorFrame(scene,p){
 const b=doorBuilding(scene,p);
 if(b){const f=buildingFrame(b),[x,z]=f.toWorld(f.cx,f.local.y+f.local.height+.061),[nx,nz]=f.toWorld(f.cx,f.local.y+f.local.height+1.061);return {x,z,ix:nx-x,iz:nz-z};}
 const x=Math.floor(p.x),z=Math.floor(p.y);
 const side=z===0?0:x===scene.width-1?1:z===scene.height-1?2:x===0?3:-1;
 if(scene.id!=="outside"&&side>=0){const [ix,iz]=[[0,1],[-1,0],[0,-1],[1,0]][side];return {x:x+.5-ix*.35,z:z+.5-iz*.35,ix,iz};}
 if(scene.id==="outside")return {x:p.x+.5,z:p.y+.5-.35,ix:0,iz:1};
 const rotation=((p.rotation??0)%4+4)%4,[ix,iz]=[[0,1],[-1,0],[0,-1],[1,0]][rotation];return {x:p.x+.5,z:p.y+.5,ix,iz};
}
export function reciprocalDoor(world,scene,portal,dest=sceneFor(world,portal.target)){
 const expected=portal.arrival??(dest===world?world.returnPoints?.[scene.id]??world.houseReturn:dest.spawn);
 const choices=(dest.portals??[]).filter(q=>q.target===scene.id&&isTravelDoor(dest,q,world));
 return choices.sort((a,b)=>expected?Math.hypot(a.x-expected.x,a.y-expected.y)-Math.hypot(b.x-expected.x,b.y-expected.y):0)[0]??null;
}
export function doorLink(source,destination){
 // Rotate destination coordinates into the source frame, with opposing inward normals.
 const raw=Math.atan2(-source.ix,-source.iz)-Math.atan2(destination.ix,destination.iz),angle=Math.atan2(Math.sin(raw),Math.cos(raw)),cs=Math.cos(angle),sn=Math.sin(angle);
 return {angle,cs,sn,x:source.x-destination.x*cs-destination.z*sn,z:source.z+destination.x*sn-destination.z*cs};
}
export function doorLocal(f,x,z){return {side:(x-f.x)*f.iz-(z-f.z)*f.ix,depth:(x-f.x)*f.ix+(z-f.z)*f.iz};}
export function doorPoint(f,side,depth){return {x:f.x+f.iz*side+f.ix*depth,z:f.z-f.ix*side+f.iz*depth};}
export function planDoorPassage(world,scene,portal,player,canOccupy){
 const dest=sceneFor(world,portal.target),back=reciprocalDoor(world,scene,portal,dest);
 if(dest===scene||!back)return null;
 let from=travelDoorFrame(scene,portal),to=travelDoorFrame(dest,back);
 const here=doorLocal(from,player.x/scene.tileSize,player.y/scene.tileSize);
 // Freestanding grid doors may be approached from either face.
 if(portal.roomDoor&&here.depth<0){from={...from,ix:-from.ix,iz:-from.iz};}
 const source=doorLocal(from,player.x/scene.tileSize,player.y/scene.tileSize),side=Math.max(-.16,Math.min(.16,source.side));
 const t=dest.tileSize,r=player.radius??11;
 let arrival=null;
 for(const depth of [Math.max(.46,r/t+.11),.65,.85,1.05,1.25,1.5]){
  for(const lateral of [-side,0]){const q=doorPoint(to,lateral,depth);if(canOccupy(dest,q.x*t,q.z*t,r)){arrival=q;break;}}if(arrival)break;
 }
 if(!arrival)return {blocked:true};
 return {from,to,dest,back,side,arrival,source:doorPoint(from,side,0),landing:doorPoint(to,-side,0),yawDelta:doorLink(from,to).angle};
}
export const DOOR_SWING_MS=650;
export const TRAVEL_DOOR_SWING_MS=360;
const WALK_CLEAR_FRACTION=.82;
export function doorOpenFraction(portal,now,player){
 if(portal.memberOnly&&!player?.paidMembership)return 0;
 if(!Number.isFinite(portal.doorTransitionAt))return portal.open?1:0;
 const t=Math.max(0,Math.min(1,(now-portal.doorTransitionAt)/(typeof portal.target==="string"?TRAVEL_DOOR_SWING_MS:DOOR_SWING_MS))),smooth=t*t*(3-2*t);
 return portal.open?smooth:1-smooth;
}
export function walkedTravelDoor(scene,player,oldX,oldY,world,moves=null,now=globalThis.performance?.now?.()??Infinity){
 if(player.mount)return null;
 const t=scene.tileSize,x=player.x/t,z=player.y/t,v=moves?.touchVector;
 const dx=v?.x??(moves?Number(moves.has("d")||moves.has("arrowright"))-Number(moves.has("a")||moves.has("arrowleft")):(player.x-oldX)/t);
 const dz=v?.y??(moves?Number(moves.has("s")||moves.has("arrowdown"))-Number(moves.has("w")||moves.has("arrowup")):(player.y-oldY)/t);
 const speed=Math.hypot(dx,dz);if(speed<.05)return null;
 let best=null,nearest=Infinity;
 for(const p of scene.portals??[]){
  if(!p.open||!isTravelDoor(scene,p,world))continue;
  // Once the panel is nearly perpendicular, the opening is already clear.
  if(doorOpenFraction(p,now,player)<WALK_CLEAR_FRACTION)continue;
  const f=travelDoorFrame(scene,p),q=doorLocal(f,x,z),approach=-(dx*f.ix+dz*f.iz)/speed;
  const depth=p.roomDoor?Math.abs(q.depth):q.depth,forward=p.roomDoor&&q.depth<0?-approach:approach;
  if(depth<-.15||depth>.72||Math.abs(q.side)>.40||forward<.35||depth>=nearest)continue;
  best=p;nearest=depth;
 }
 return best;
}
