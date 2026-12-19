import {BOARDWALK_WALK,centralLocal,STATION_ROOMS,TERMINAL_LOWER,TRAIN_HALLS} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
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
const STATION_FADE_RANGE=7;
const stationBox=(u0,u1,v0,v1)=>({u0,u1,v0,v1});
const stationDistance=(u,v,box)=>Math.hypot(Math.max(box.u0-u,0,u-box.u1),Math.max(box.v0-v,0,v-box.v1));
const centralSpeakers=[...STATION_ROOMS,...TRAIN_HALLS];
// Covers the actual house and platforms, not the paths, aprons or footbridges.
// In particular, part of the park walkway is a raised deck but it is not a PA zone.
const regionalHouse=shift=>stationBox(2.84+shift,8.16+shift,-5.29,5.29);
const regionalSpeakers=[
 regionalHouse(0),stationBox(.645,2.395,-7,7)
];
const regionalReturnSpeakers={
 "terminal-one-intermediate":stationBox(-5.67,-3.97,-6.5,6.5),
 "terminal-one-coast":stationBox(-2.855,-1.105,-7,7)
};
const boardwalkPlatform=stationBox(BOARDWALK_WALK.platformLip,BOARDWALK_WALK.platformEdge,BOARDWALK_WALK.platformNorth,BOARDWALK_WALK.platformSouth);
const boardwalkHouse=regionalHouse(BOARDWALK_WALK.houseShift);
export function routeOneRadio(world,scene,player){
 const stops=world?.terminalOne?.stops;
 if(!scene||!player||!stops)return null;
 if(scene.terminalCar===true)return railwayPA;
 if(scene!==world||!scene.tileSize)return null;
 const {x,z}=position(player,scene.tileSize);
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 let distance=Infinity;
 for(const stop of stops.values()){
  if(stop.stationId==="willowfin-central"){
   const {u,v}=centralLocal(stop,x,z);
   for(const box of centralSpeakers)distance=Math.min(distance,stationDistance(u,v,box));
   if(player.stationTunnel)distance=Math.min(distance,stationDistance(u,v,TERMINAL_LOWER));
  }else{
   const dx=x-stop.x-.5,dz=z-stop.y-.5,u=stop.rotation===1?dz:dx,v=stop.rotation===1?-dx:dz;
   if(stop.stationId==="starlight-boardwalk"){
    distance=Math.min(distance,stationDistance(u,v,boardwalkPlatform),stationDistance(u,v,boardwalkHouse));
   }else{
    for(const box of regionalSpeakers)distance=Math.min(distance,stationDistance(u,v,box));
    const returnPlatform=regionalReturnSpeakers[stop.stationId];
    if(returnPlatform)distance=Math.min(distance,stationDistance(u,v,returnPlatform));
   }
  }
  if(distance===0)return railwayPA;
 }
 if(distance>=STATION_FADE_RANGE)return null;
 const t=distance/STATION_FADE_RANGE;
 return {...railwayPA,volume:railwayPA.volume*(1-t*t*(3-2*t)),spill:true};
}
