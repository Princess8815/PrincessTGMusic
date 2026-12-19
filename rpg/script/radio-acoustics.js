import {centralLocal,centralDeckAt,stationRoomAt,TRAIN_HALLS,regionalPlatformDeckAt} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {travelDoorFrame} from "./house.js";
import {isStarlightBusiness} from "./starlight-poster.js?v=starlight-ep2-1";

export const RADIO_RANGE=24;
export const RADIO_KINDS=new Set(["tabletop_radio","boombox_radio","console_radio","pocket_radio"]);
const HOUSE_RANGE=6, STORE_RANGE=5;
const entranceCache=new WeakMap();
const fade=(distance,range)=>Math.max(0,1-(distance/range)**1.7);
const position=(p,t)=>({x:p.x/t,z:p.y/t});
const center=o=>({x:o.x+(o.w??1)/2,z:o.y+(o.h??1)/2});
const doorDistance=(p,door)=>((p.x-door.x)*door.ix+(p.z-door.z)*door.iz<-.35)?Infinity:Math.hypot(p.x-door.x,p.z-door.z);

export function audibleRadio(objects,player,tileSize,isOn){
 if(!player||!tileSize)return null;
 const p=position(player,tileSize);
 let best=null,distance=RADIO_RANGE;
 for(const o of objects??[]){
  const f=o.furniture;
  if(!f||!RADIO_KINDS.has(f.kind)||!isOn(f.id))continue;
  const pos=center(o),d=Math.hypot(p.x-pos.x,p.z-pos.z);
  if(d<distance){best=f;distance=d;}
 }
 return best?{id:best.id,distance,volume:fade(distance,RADIO_RANGE)}:null;
}
function entrances(world){
 const old=entranceCache.get(world);
 if(old&&old.portals===world.portals&&old.revision===world.assetRevision)return old;
 const house=world.interiors?.house;
 const entry=(world.portals??[]).find(p=>p.id==="house-entry")??(world.portals??[]).find(p=>p.target==="house");
 const exit=house?.portals?.find(p=>p.id==="house-exit")??house?.portals?.find(p=>p.target==="outside");
 const farmhouse=entry&&exit?{inside:travelDoorFrame(house,exit),outside:travelDoorFrame(world,entry)}:null;
 const stores=(world.portals??[]).filter(p=>isStarlightBusiness(world.interiors?.[p.target])).map(p=>({id:p.target,frame:travelDoorFrame(world,p)}));
 const result={house,farmhouse,stores,portals:world.portals,revision:world.assetRevision};
 entranceCache.set(world,result);
 return result;
}
export function farmhouseRadio(world,scene,player,isOn){
 if((scene.id!=="outside"&&scene.id!=="house")||!scene.tileSize)return null;
 const {house,farmhouse}=entrances(world);
 if(!farmhouse)return null;
 const inside=scene.id==="house",listenerDoor=inside?farmhouse.inside:farmhouse.outside,sourceDoor=inside?farmhouse.outside:farmhouse.inside;
 const p=position(player,scene.tileSize),listeningDistance=doorDistance(p,listenerDoor);
 if(listeningDistance>=HOUSE_RANGE)return null;
 let best=null;
 for(const o of (inside?world:house).estateObjects??[]){
  const f=o.furniture;
  if(!f||!RADIO_KINDS.has(f.kind)||!isOn(f.id))continue;
  const sourceDistance=doorDistance(center(o),sourceDoor);
  if(sourceDistance>=HOUSE_RANGE)continue;
  const volume=.44*fade(sourceDistance,HOUSE_RANGE)*fade(listeningDistance,HOUSE_RANGE);
  if(volume>(best?.volume??0))best={id:f.id,distance:sourceDistance+listeningDistance,volume,muffled:true};
 }
 return best;
}
export function outdoorStoreRadio(world,scene,player){
 if(scene.id!=="outside"||!scene.tileSize)return null;
 const p=position(player,scene.tileSize);
 let best=null;
 for(const {id,frame} of entrances(world).stores){
  const distance=doorDistance(p,frame);
  if(distance>=STORE_RANGE)continue;
  const volume=.28*fade(distance,STORE_RANGE);
  if(volume>(best?.volume??0))best={id:"business:"+id,businessId:id,volume,muffled:true};
 }
 return best;
}

export const ROUTE_ONE_RADIO_STATION="metal";
// One receiver across the PA speakers and coach, so boarding doesn't cut the song.
const railwayPA=Object.freeze({id:"route-1-pa",volume:.42});
export function routeOneRadio(world,scene,player){
 if(!scene||!player||!world?.terminalOne)return null;
 if(scene.terminalCar===true)return railwayPA;
 if(scene!==world||!scene.tileSize)return null;
 const {x,z}=position(player,scene.tileSize);
 const central=world.terminalOne.stops.get("willowfin-central");
 if(central){
  const {u,v}=centralLocal(central,x,z);
  const inHall=TRAIN_HALLS.some(h=>u>=h.u0&&u<=h.u1&&v>=h.v0&&v<=h.v1);
  if(inHall||stationRoomAt(u,v)||(player.stationTunnel&&centralDeckAt(world,x,z)!==null))return railwayPA;
 }
 if(regionalPlatformDeckAt(world,x,z)!==null)return railwayPA;
 for(const stop of world.terminalOne.stops.values()){
  if(stop===central)continue;
  const dx=x-stop.x-.5,dz=z-stop.y-.5,u=stop.rotation===1?dz:dx,v=stop.rotation===1?-dx:dz;
  // Regional ticket halls plus the short path to their platforms.
  if(u>=2.395&&u<=8.02&&Math.abs(v)<=5.13)return railwayPA;
 }
 return null;
}
