import {areaInfo,SIZE} from "./world-atlas.js";
import {areaAtGlobal} from "./expedition.js";
import {areaTileBounds} from "./tile-coordinates.js";
import {ownedLand} from "./farm-land.js";
import {walkHeight} from "./landscape-3d.js";

import {safeAreaContains} from "./safe-area-edits.js";
export const SAFE_ZONE_STROKE="#68ead8",SAFE_ZONE_FILL="#43d1c133";
const safeRooms=new Set(["house","townhall","blacksmith","forge","shop","sawmill","bank","ikea","clover-farmhouse","clover-barn","clover-coop"]);
const inRect=(r,x,y)=>r&&x>=r.x&&y>=r.y&&x<r.x+r.width&&y<r.y+r.height;
const settlement=a=>!!a&&(a.terrain==="i"||(a.x===49&&a.y===49));
export function safeOutdoorArea(w,a){return !!a&&(settlement(a)||ownedLand(w,a.x,a.y));}

export function weaponZone(scene,p,rangeRun=false){
 if(!scene||!p)return null;
 if(rangeRun)return {kind:"range",key:scene.id+":range",label:"Archery range"};
 if(scene.dungeon||scene.hedgeMaze||scene.customMineFloor||scene.id==="knight-arena")return {kind:"dungeon",key:scene.id,label:"Dungeon"};
 if(scene.arcade||scene.arcadeBar)return {kind:"restricted",key:scene.id,label:"Safe zone"};
 if(scene.id!=="outside")return safeRooms.has(scene.id)||scene.railStation||scene.railCar||/^estate-/.test(scene.id)||scene.weaponSafe===true?{kind:"safe",key:scene.id,label:"Safe zone"}:null;
 const t=scene.tileSize,x=p.x/t,y=p.y/t;
 if(inRect(scene.cloverFarm,x,y))return {kind:"safe",key:"clover-farm",label:"Safe zone"};
 const a=scene.areaAt?.(Math.floor(x),Math.floor(y))??areaAtGlobal(x,y);
 if(!safeOutdoorArea(scene,a))return scene.customSafeAreas?.some(r=>safeAreaContains(r,x,y))?{kind:"safe",key:"custom-safe-area",label:"Safe zone"}:null;
 const key=ownedLand(scene,a.x,a.y)?"farm-estate":a.x===49&&[46,47].includes(a.y)?"silverfin-city":"outdoor:"+a.x+","+a.y;
 return {kind:"safe",key,label:"Safe zone"};
}

export function nearbyMonster(scene,p,canOccupy,radius=4){
 if(!scene?.enemies?.length||!p||!canOccupy)return false;
 const t=scene.tileSize;
 return scene.enemies.some(e=>{
  if(!(e.hp>0)||e.dummy||e.burrow||["cow","chicken","horse","range_target","range_axolotl"].includes(e.def?.appearance))return false;
  const dx=e.x-p.x,dy=e.y-p.y,steps=Math.ceil(Math.hypot(dx,dy)/Math.max(1,t/4));
  if(Math.hypot(dx,dy)>t*radius)return false;
  if(Math.abs(walkHeight(scene,e.x/t,e.y/t)-walkHeight(scene,p.x/t,p.y/t))>1.6)return false;
  for(let i=1;i<steps;i++)if(!canOccupy(scene,p.x+dx*i/steps,p.y+dy*i/steps,1))return false;
  return true;
 });
}

export function syncWeaponZone(game){
 const p=game.player,s=game.scene,zone=weaponZone(s,p,game.rangeRun),old=game.weaponZoneState;
 if(!p)return null;
 const key=zone?.key??s?.id,same=key===old?.key,wasThreat=same&&!!old?.threat;
 // Passive monsters count, but harmless livestock and training targets do not.
 // One extra tile of hysteresis avoids toggling at the edge of a group.
 const radius=zone?.kind==="dungeon"?4:3;
 const threat=Boolean((zone?.kind==="safe"||zone?.kind==="dungeon"||!zone&&(s?.id==="outside"||s?.id==="expedition"))&&nearbyMonster(s,p,game.canOccupy,radius+(wasThreat?1:0)));
 const pending=threat&&(!wasThreat||old?.pending)&&!!(p.sprinting||p.climb||p.swimY!=null);
 game.weaponZoneState=key?{...zone,key,threat,pending}:null;
 if((zone?.kind==="safe"&&!threat&&(!same||wasThreat)||zone?.kind==="restricted")&&!p.weaponSheathed)game.sheatheWeapon?.(zone.kind==="safe"?"Weapon sheathed · Safe zone":"");
 if(threat&&(!wasThreat||old?.pending)&&!pending&&p.weaponSheathed)game.unsheatheWeapon?.(true,"Monster nearby");
 return game.weaponZoneState;
}

let settlementAreas;
function allSettlements(){
 if(!settlementAreas){
  settlementAreas=[];
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const a=areaInfo(x,y);if(settlement(a))settlementAreas.push(a);}
 }
 return settlementAreas;
}
// Shared boundaries mean local and world maps highlight what the weapon rule uses.
export function safeZoneRects(scene,custom=scene?.customSafeAreas){
 if(!scene)return [];
 if(scene.id!=="outside")return ["safe","restricted"].includes(weaponZone(scene,{})?.kind)?[{x:0,y:0,width:scene.width,height:scene.height}]:[];
 const fields=["49,51",...(scene.farmLand??[])].flatMap(key=>{
  const [x,y]=key.split(",").map(Number);
  return ownedLand(scene,x,y)?[areaInfo(x,y)]:[];
 });
 return [...allSettlements(),...fields].map(a=>({...areaTileBounds(a),name:ownedLand(scene,a.x,a.y)?"Willowfin Farm":a.name})).concat(scene.cloverFarm?[{...scene.cloverFarm,name:"Clover Farm"}]:[],(custom??[]).map(r=>({...r,name:"Custom safe area"})));
}
export function paintSafeZones(ctx,scene,bounds,project,lineWidth=2,onRect,custom){
 const {x,y,width,height}=bounds;
 ctx.save();ctx.lineWidth=lineWidth;ctx.strokeStyle=SAFE_ZONE_STROKE;ctx.fillStyle=SAFE_ZONE_FILL;
 for(const r of safeZoneRects(scene,custom)){
  if(r.x>=x+width||r.x+r.width<=x||r.y>=y+height||r.y+r.height<=y)continue;
  const [left,top]=project(r.x,r.y),[right,bottom]=project(r.x+r.width,r.y+r.height);
  ctx.fillRect(left,top,right-left,bottom-top);
  ctx.strokeRect(left,top,right-left,bottom-top);onRect?.(r,left,top,right,bottom);
 }
 ctx.restore();
}
