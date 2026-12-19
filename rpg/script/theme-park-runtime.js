import {outdoorParkContains} from "./theme-park-world.js";
import {PARK_RIDES,createParkRideRuntime,tickParkRides,parkRideInteract,parkRidePrompt,parkRideGuests,parkRideVehicles} from "./theme-park-rides.js?v=axolotl-slidewheel-1";
import {creditParkGame,creditParkRide,openParkStory} from "./theme-park-quest.js?v=boardwalk-clues-1";
import {openThemeParkGame} from "./theme-park-games.js?v=midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1";
import {canOccupy} from "./world.js?v=boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-ride-queues-1-axolotl-slidewheel-1";

export const parkRideLocked=g=>["boarding","riding","unloading"].includes(g.parkRideFrame?.phase);
const tilePoint=g=>({x:g.player.x/g.scene.tileSize,z:g.player.y/g.scene.tileSize});
function getPark(g,now){
 const s=g.scene;const park=s?.themePark?s:s?.outdoorBoardwalk;
 if(!park||(!s.themePark&&!outdoorParkContains(s,g.player.x/s.tileSize,g.player.y/s.tileSize,2)))return null;
 if(g.parkRuntime?.scene!==s||g.parkRuntime.player!==g.player)g.parkRuntime={scene:s,player:g.player,rides:createParkRideRuntime(park.parkStations,now)};
 return g.parkRuntime.rides;
}
export function updatePark(g,now){
 const p=g.player,scene=g.scene,runtime=getPark(g,now);
 if(!runtime){
  if(g.parkRideFrame){p.jumpHeight=0;p.parkRideView=null;g.parkRideFrame=null;g.parkRideAnchor=null;}
  g.parkRuntime=null;
  return false;
 }
 const previous=g.parkRideFrame,next=tickParkRides(runtime,{...tilePoint(g),now,active:true});
 g.parkRideFrame=next;
 const locked=parkRideLocked(g),wasLocked=["boarding","riding","unloading"].includes(previous?.phase);
 p.parkRideView={vehicles:parkRideVehicles(runtime),guests:parkRideGuests(runtime),player:next};
 if(next.message&&next.message!==previous?.message)g.notify(next.message);
 if(locked&&!wasLocked){const e=next.safeExit;g.parkRideAnchor={x:Number.isFinite(e?.x)?e.x*scene.tileSize:p.x,y:Number.isFinite(e?.z)?e.z*scene.tileSize:p.y,mapId:p.mapId,facing:p.facing};g.clearKeys();g.combat.stop();g.workQueue.cancel("");}
 if(locked&&next.pose){
  p.x=next.pose.x*scene.tileSize;p.y=next.pose.z*scene.tileSize;p.jumpHeight=Math.max(0,next.pose.y);
  p.moving=false;p.sprinting=false;p.jumpActive=false;
 }
 if(!locked&&wasLocked){
  const point=next.safeExit??previous?.safeExit;
  if(point&&Number.isFinite(point.x)&&Number.isFinite(point.z)){p.x=point.x*scene.tileSize;p.y=point.z*scene.tileSize;}
  else if(g.parkRideAnchor){p.x=g.parkRideAnchor.x;p.y=g.parkRideAnchor.y;}
  p.jumpHeight=0;g.parkRideAnchor=null;g.clearKeys();
 }
 if(next.completedRideId)creditParkRide(g,next.completedRideId);
 return locked;
}
export function parkInteractive(g){
 const scene=g.scene;if(!scene||g.player?.mount)return null;
 const t=scene.tileSize,p=g.player,pos={x:p.x/t,z:p.y/t},park=scene.themePark?scene:scene.outdoorBoardwalk;
 if(!park||(!scene.themePark&&!outdoorParkContains(scene,pos.x,pos.z,2)))return null;
 let best=null,dist=2.1;
 for(const o of park.objects){
  if(!["park-ride","park-game","park-clue","park-npc"].includes(o.type))continue;
  const d=Math.hypot(o.x+.5-pos.x,o.y+.5-pos.z);
  if(d<=dist){best=o;dist=d;}
 }
 const runtime=g.parkRuntime?.rides;
 if(runtime){
  for(const s of park.parkStations){
   const hint=parkRidePrompt(runtime,s.id,pos);
   if(hint&&(!best||best.type==="park-ride"||hint.active===true))return {type:"park-ride",rideId:s.id,label:PARK_RIDES[s.id].name,parkHint:hint};
  }
 }
 return best;
}
export function parkPrompt(g){
 if(parkRideLocked(g))return "";
 const o=parkInteractive(g);if(!o)return "";
 if(o.type==="park-ride"){const h=o.parkHint;return (typeof h==="string"?h:h?.label??h?.message)??("Join line for "+PARK_RIDES[o.rideId].name);}
 if(o.type==="park-npc")return "Talk to Iris Tidemark";
 if(o.type==="park-game")return "Play "+o.label;
 return o.id==="founders-signal"?"Inspect the old signal":"Inspect "+(o.label??"clue");
}
export function interactPark(g){
 if(parkRideLocked(g))return true;
 const o=parkInteractive(g);if(!o)return false;
 if(o.type==="park-ride"){
  const now=performance.now(),runtime=getPark(g,now),result=parkRideInteract(runtime,o.rideId,{now,...tilePoint(g)});
  if(result?.message)g.notify(result.message);
  if(result?.handled)updatePark(g,now);
  return result?.handled===true;
 }
 if(o.type==="park-game"){
  const t=g.scene.tileSize,p=g.player,x=o.x+.5,
   portrait=(g.canvas?.clientHeight??0)>(g.canvas?.clientWidth??0)*1.16;
  const stand=[portrait?2.05:1.65,1.85,2.1].map(d=>({x,z:o.y+.5+d})).find(q=>canOccupy(g.scene,q.x*t,q.z*t,p.radius??11,{terrainSlopes:true}));
  if(!stand||p.y/t<o.y+.95||Math.hypot(p.x-stand.x*t,p.y-stand.z*t)>2.25*t){g.notify("Walk to the front of the booth to play.");return true;}
  g.mobile?.setMenu(false);
  if(!openThemeParkGame(g,o.gameId,{booth:o,stand,onFinish:r=>creditParkGame(g,r)}))g.notify("Stand safely in front of the booth to play.");
  return true;
 }
 return openParkStory(g,o.id);
}
