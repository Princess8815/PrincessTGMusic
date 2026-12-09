import {minePortalAllowed} from "./custom-mines.js";
import {doorBuilding,buildingDoorApproach} from "./building-access-3d.js";
import {interactionScore} from "./interaction-reach.js";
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
    const b=doorBuilding(scene,portal),t=scene.tileSize;
    const wall=portal.devWall;
    const approach=b?buildingDoorApproach(b,player.x/t,player.y/t):null;
    const x=approach?approach.point[0]*t:(portal.x+.5+(wall?wall.dx*Math.max(0,wall.d-.65):0))*t,y=approach?approach.point[1]*t:(portal.y+.5+(wall?wall.dz*Math.max(0,wall.d-.65):0))*t;
    // Doors are reached from their front, not through a side or rear wall.
    if(approach&&!approach.allowed)continue;
    const d=interactionScore(player,x,y,b?t*1.05:wall||portal.devShaft||portal.customPitSide||portal.devShaftExit?t*1.35:t*.95,t*.15);
    if(d<distance){nearest=portal;distance=d;}
  }
  return nearest;
}
export function portalMembershipAllowed(world,player,portal){
 return player.paidMembership===true||!(portal.paidRequired===true||world.interiors?.[portal.target]?.paidRequired===true);
}
export function moveThroughPortal(world,player,portal,{developer=false}={}){
  if(!(developer&&player.devEditing===true)&&!portalMembershipAllowed(world,player,portal))return sceneFor(world,player.mapId);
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
 if(!p||p.roomStair||p.deepGate||p.deepDecision||p.devShaft||p.devShaftExit||p.devPitLadder||p.devMountainMine||p.devWall||p.caveExit)return false;
 if(p.roomDoor||p.estatePortal)return true;
 if(scene.dungeon||scene.mine||world.interiors?.[p.target]?.dungeon||world.interiors?.[p.target]?.mine)return false;
 return p.target==="outside"||!!doorBuilding(scene,p)||scene.tiles?.[Math.floor(p.y)]?.[Math.floor(p.x)]==="D"||(scene.id==="outside"&&!!world.interiors?.[p.target]?.portals?.some(q=>q.target==="outside"&&!q.roomStair&&!q.devShaftExit));
}
export function walkedTravelDoor(scene,player,oldX,oldY,world,moves=null){
 if(player.mount)return null;
 const t=scene.tileSize,x=player.x/t,y=player.y/t,v=moves?.touchVector;
 const dx=v?.x??(moves?Number(moves.has("d")||moves.has("arrowright"))-Number(moves.has("a")||moves.has("arrowleft")):(player.x-oldX)/t);
 const dy=v?.y??(moves?Number(moves.has("s")||moves.has("arrowdown"))-Number(moves.has("w")||moves.has("arrowup")):(player.y-oldY)/t);
 const speed=Math.hypot(dx,dy);if(speed<.05)return null;
 let best=null,nearest=Infinity;
 for(const p of scene.portals??[]){
  if(!p.open||!isTravelDoor(scene,p,world))continue;
  const b=doorBuilding(scene,p),approach=b?buildingDoorApproach(b,x,y):null;
  if(approach&&!approach.allowed)continue;
  const [a,c]=approach?approach.point:[p.x+.5,p.y+.5],ox=a-x,oy=c-y,d=Math.hypot(ox,oy);
  const limit=b?1.12:.95;
  // Use intended movement even when the wall has already stopped the player.
  if(d>limit||d>=nearest||(d>.12&&(ox*dx+oy*dy)/speed<d*.45))continue;
  const side=p.y===0?0:p.x===scene.width-1?1:p.y===scene.height-1?2:p.x===0?3:-1;
  if(!b&&!p.roomDoor&&side>=0&&[[0,-1],[1,0],[0,1],[-1,0]][side][0]*dx+[[0,-1],[1,0],[0,1],[-1,0]][side][1]*dy<=0)continue;
  best=p;nearest=d;
 }
 return best;
}
