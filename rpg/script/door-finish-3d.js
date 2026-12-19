import {BANK_DOOR,buildingStyle,buildingKind} from "./building-style-3d.js?v=matching-bank-door-1";
import {doorBuilding} from "./building-access-3d.js";
import {reciprocalDoor} from "./house.js?v=door-flow-1";

// Door finishes are independent of the surrounding wall. Prefer distinctive
// storefront finishes to generic timber; keep the bank's existing design.
const finishes={
 "arcade":[0x37546b,0x58b7c8],"bank":[BANK_DOOR.color,BANK_DOOR.frame],
 "willowfin-computer-shop":[0x326b76,0x315b66],"ikea":[0x416a98,0x365b80],
 "willowfin-library":[0x765037,0x8f6447],"arcade-bar":[0x9a683e,0xc59e69],
 "townhall":[0x79513a,0x80512f],"forge":[0x594c41,0x6d5f51],
 "blacksmith":[0x725139,0x8e7258],"exchange":[0x85633e,0x86653c],
 "academy":[0x576777,0x526274],"shop":[0x885a37,0x785234],
 "sawmill":[0x6d4b30,0x674a31],"farmhouse":[0x805a38,0x936d4d],
 "player-house":[0x9a6742,0x9a7453],"barn":[0x81533d,0x734d3b],
 "coop":[0x805735,0x896b43],"stable":[0x70543a,0x675747],
 "seedmaker":[0x6c7152,0x53664b],"archives":[0x5c6384,0x636777],
 "guild":[0x4d596d,0x59646b],"merchant":[0x8a5d43,0x674b36],"inn":[0x8b5d49,0x6c4b36]
};
const timber=[0x90623a,0x79563f],steel=[0x555f64,0x899398];
const priorities=Object.keys(finishes);
const theme=scene=>scene?.arcadeBar?"arcade-bar":scene?.arcade?"arcade":Object.hasOwn(finishes,scene?.id)?scene.id:buildingKind({id:scene?.id});
const rank=kind=>{const i=priorities.indexOf(kind);return i<0?Infinity:i;};

export function facadeDoorFinish(portal,style,width,{building,back}={}){
 const name=portal?.target;
 const kind=building?buildingKind(building):name?theme({id:name}):null;
 const styleKind=style?.[4];
 const bespoke=name==="bank"||name==="arcade"||name==="willowfin-library"||name==="willowfin-computer-shop";
 const finish=finishes[bespoke?name:kind]??(styleKind==="arcade"?finishes.arcade:[0x946741,style?.[2]??timber[1]]);
 const metal=Boolean(portal?.metal||back?.metal);
 const [color,frame]=metal?steel:finish;
 return {color,frame,metal,width:name==="bank"?BANK_DOOR.width:Math.min(.82,(width??2)*.48),height:name==="bank"?BANK_DOOR.height:1.58};
}

export function matchedDoorFinish(scene,portal,world){
 const dest=portal.target==="outside"?world:world?.interiors?.[portal.target];
 const back=dest&&reciprocalDoor(world,scene,portal,dest);
 if(scene.id==="outside"||portal.target==="outside"){
  const outside=scene.id==="outside"?scene:dest,entry=scene.id==="outside"?portal:back;
  const building=outside&&entry&&doorBuilding(outside,entry);
  const keyed=entry??{target:scene.id,metal:portal.metal};
  return facadeDoorFinish(keyed,buildingStyle(building??{id:keyed.target}),building?.width,{building,back:scene.id==="outside"?back:portal});
 }
 const a=theme(scene),b=theme(dest??{id:portal.target});
 const best=rank(a)<=rank(b)?a:b,metal=Boolean(portal.metal||back?.metal);
 const [color,frame]=metal?steel:finishes[best]??timber;
 return {color,frame,metal};
}
