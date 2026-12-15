import {LAW_GARDEN_TILE,PARK_ORIGIN} from "./theme-park-world.js";
import {drawAltarStone} from "./altar-stone-art.js";
import {AIR_WIDTH,AIR_HEIGHT,AIR_SPAWN,AIR_EXIT,AIR_CENTER,airSanctuaryTiles} from "./air-sanctuary.js";
import {roomScene} from "./dev-rooms.js";

const themes = {
 air: ["Whisperwind Walk", "l", 0xa0e4ed, [3, 9, 5], "Follow the gaps in the pale windbreaks."],
 fire: ["The Ember Weave", "o", 0xf29c56, [10, 3, 11, 6], "Wind between the dark basalt ridges. Gold inlays mark the safe way."],
 earth: ["The Root Galleries", "d", 0x9cb26e, [3, 8, 2, 9], "Trace the openings between the layers of packed earth."],
 water: ["The Tidal Crossing", "u", 0x49bbf2, [3, 10, 4], "Cross at the dry stepping bridges. Each pool has a ladder."],
 body: ["The Hall of Forms", "a", 0xf6c79d, [8, 4, 8, 3], "Find the staggered breaks in the marble halls."],
 flesh: ["The Heartstone Grotto", "r", 0xe877a7, [4, 11, 8, 3], "Follow the inlaid stones through the red grotto."],
 mind: ["The Thought Labyrinth", "k", 0xaeb2f1, [10, 5, 11, 2], "The right turns alternate. Look for a gold inlay before committing."],
 chaos: ["The Crooked Vault", "g", 0xdc934d, [11, 3, 8, 2, 7], "The jagged galleries have blind alcoves. The gaps with gold lead onwards."],
 cosmic: ["The Starwell", "c", 0x978cec, [10, 3, 9, 4], "Find the route between clusters of crystal."],
 astral: ["The Moonlit Narrows", "i", 0x93bafb, [2, 10, 4, 9, 5], "Cross the silver narrows and follow the moonstone inlays."],
 death: ["The Silent Ossuary", "t", 0xa4aca4, [10, 6, 2, 9], "Take the gaps between the slate partitions."],
 blood: ["The Garnet Arches", "b", 0xe17a83, [9, 2, 10, 5, 11], "Circle the basalt columns toward the garnet light."],
 arcana: ["The Prismatic Archive", "c", 0xefbaff, [3, 11, 3, 10, 5], "Find inlays between alternating crystal bays."],
 law: ["The Hall of Accord", "a", 0xeedca1, [4, 10, 6, 2, 9], "Follow the brass seals through the marble galleries to the scales."],
 axorune: ["The Axolotl Sanctuary", "m", 0xffa8d5, [10, 3, 10, 3, 7], "Cross the sanctuary pools and follow the coral-pink light."]
};
export const ARCANE_ALTAR_TYPES = Object.freeze(Object.keys(themes));
const memberAltars = new Set(["astral", "blood", "arcana", "axorune"]);
const capital = type => type[0].toUpperCase() + type.slice(1);
const typeOk = type => Object.hasOwn(themes, type);
const idFor = type => "arcane-altar-" + type;
const altarName = type => capital(type) + " Altar";
const portalFor = (world, type) => world.portals?.find(p => p.arcaneAltar === type && !p.arcaneExit);

const PARK_ID="starlight-boardwalk";
// The starter Air Altar stays in its original overworld clearing.
export const BOARDWALK_AIR_ALTAR=Object.freeze({x:16,y:-36});
export const BOARDWALK_AIR_RETURN=Object.freeze({x:16,y:-37});
const LEGACY_STARTER_AIR=[{x:34,y:22},{x:16,y:-36}];
const atTile=(x,y,point)=>x===point.x&&y===point.y;
const outdoorAltarArrival=portal=>portal.arcaneAltar==="air"&&atTile(portal.x,portal.y,BOARDWALK_AIR_ALTAR)?{...BOARDWALK_AIR_RETURN}:{x:portal.x,y:portal.y};
const parkLawPortal=world=>portalFor(world.interiors?.[PARK_ID]??{},"law");

// Keep a reachable starter altar when the shared editor has not placed one.
export function installStarterAirAltar(world,x=BOARDWALK_AIR_ALTAR.x,y=BOARDWALK_AIR_ALTAR.y){
 if(portalFor(world,"air"))return false;
 const target=idFor("air"),portal={assetId:target,x,y,target,arcaneAltar:"air",arcaneRotation:0,starterAir:true,label:"Enter Air Altar"};
 world.portals.push(portal);
 const arrival=outdoorAltarArrival(portal);
 world.interiors[target]=makeArcaneAltarScene(world,"air",portal,world.id,arrival);
 world.returnPoints[target]=arrival;
 world.assetRevision=(world.assetRevision??0)+1;
 return true;
}

export function installThemeParkLawAltar(world){
 const outdoor=!!world.outdoorBoardwalk,park=outdoor?world:world.interiors?.[PARK_ID];
 const {x:lx,y:ly}=LAW_GARDEN_TILE,x=lx+(outdoor?PARK_ORIGIN.x:0),y=ly+(outdoor?PARK_ORIGIN.y:0);
 if(!park||parkLawPortal(world)||portalFor(world,"law")||park.portals?.some(p=>p.x===x&&p.y===y))return false;
 const target=idFor("law"),portal={assetId:target,x,y,target,arcaneAltar:"law",arcaneRotation:0,label:"Enter Law Altar"};
 (park.portals??=[]).push(portal);
 world.interiors[target]=makeArcaneAltarScene(world,"law",portal,park.id,{x,y:y+1});
 if(outdoor)(world.returnPoints??={})[target]={x,y:y+1};
 park.assetRevision=(park.assetRevision??0)+1;
 return true;
}

export function arcaneAltarCatalogue() {
 return {name:"Arcane Altars",items:ARCANE_ALTAR_TYPES.map(id=>({kind:"arcane-altar",id,name:altarName(id)+(memberAltars.has(id)?" · Members":""),w:1,h:1,rotation:0,entries:[]}))};
}

export function arcaneAltarAssetAt(scene,x,y) {
 const p=scene.portals?.find(a=>a.arcaneAltar&&!a.arcaneExit&&a.x===x&&a.y===y);
 return p?{kind:"arcane-altar",id:p.arcaneAltar,name:altarName(p.arcaneAltar),x,y,source:p.assetId,w:1,h:1,rotation:p.arcaneRotation,entries:[]}:null;
}

export function arcaneAltarPlacementCheck(world, asset, x, y, check, origin) {
 if(world.id!=="outside"||!typeOk(asset.id))return "Place a valid altar on outdoor shared ground";
 if(asset.id==="law"&&parkLawPortal(world))return "Law Altar already stands in the Starlight Boardwalk garden.";
 const current=portalFor(world,asset.id);
 if(current&&!current.starterAir&&current.assetId!==asset.source)return altarName(asset.id)+" already exists. Pick it up to move it.";
 if(current?.x===x&&current.y===y)return "";
 return check(world,{kind:"object",id:"arcane-altar-install",source:asset.source||null,w:1,h:1},x,y,origin);
}

export function makeArcaneAltarScene(world,type,portal,source=world.id,arrival={x:portal.x,y:portal.y}) {
 const [name,material,color,gates]=themes[type];
 if(type==="air"){
  const id=idFor(type),room={id,name,width:AIR_WIDTH,height:AIR_HEIGHT,tiles:airSanctuaryTiles(),spawn:AIR_SPAWN,exit:AIR_EXIT,enemies:[],props:[],stairs:[]};
  const scene=roomScene(world,room,id,source,arrival,false);
  scene.devRoom=false;scene.airSanctuary=true;scene.paidRequired=portal.paidRequired;
  scene.arcaneTrial={type,color,center:AIR_CENTER,marks:[]};
  scene.portals[0]={...scene.portals[0],arcaneAltar:type,arcaneExit:true,arcaneRotation:2,label:"Leave Air Altar"};
  return scene;
 }
 const width=15, height=12+3*gates.length, middle=(width-1)/2, center={x:middle,y:3};
 const tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>x===0||x===width-1||y===0||y===height-1?material:"."));
 const marks=[];
 gates.forEach((gap,k)=>{
  const y=height-6-k*3,wet=type==="water"||type==="axorune"&&k%2===0;
  for(let x=1;x<width-1;x++)if(x!==gap&&x!==gap+1)tiles[y][x]=wet?(k%2===0?"1":"2"):material;
  if(!wet){
   const spur=gap<=middle?width-3:2;
   tiles[y+1][spur]=material;
   if(k%2===0)tiles[y-1][spur]=material;
  }
  marks.push({x:gap+.5,y});
 });
 const id=idFor(type),exit={x:middle,y:height-2};
 const room={id,name,width,height,tiles:tiles.map(row=>row.join("")),spawn:{x:middle,y:height-3},exit,enemies:[],props:[],stairs:[]};
 const scene=roomScene(world,room,id,source,arrival,false);
 scene.devRoom=false;scene.paidRequired=portal.paidRequired;
 scene.arcaneTrial={type,color,center,marks};
 scene.portals[0]={...scene.portals[0],arcaneAltar:type,arcaneExit:true,arcaneRotation:0,label:"Leave "+altarName(type)};
 return scene;
}

export function applyArcaneAltarEdit(world,e,check) {
 if(e.mapId&&e.mapId!=="outside"||world.id!=="outside"||!typeOk(e.id)||typeof e.uid!=="string"||!e.uid||e.uid.length>100)return false;
 const old=portalFor(world,e.id),id=idFor(e.id);
 // Old installations on the former default tile should point to the Boardwalk
 // clearing too. Preserve authored Air Altars at all other locations.
 const legacyAir=e.id==="air"&&world.alwaysStarterAir&&LEGACY_STARTER_AIR.some(p=>atTile(e.x,e.y,p));
 const {x,y}=legacyAir?BOARDWALK_AIR_ALTAR:e;
 if(e.action==="remove"){
  if(!old||old.starterAir||old.assetId!==e.source)return false;
 }else if(e.action==="move"||e.action==="place"){
  if(e.action==="move"?(!old||old.assetId!==e.source):!!old&&!old.starterAir)return false;
  if(arcaneAltarPlacementCheck(world,e,x,y,check))return false;
 }else return false;
 world.interiors??={};world.returnPoints??={};
 if(old)world.portals=world.portals.filter(p=>p!==old);
 if(e.action==="remove"){delete world.interiors[id];delete world.returnPoints[id];if(e.id==="air"&&world.alwaysStarterAir)installStarterAirAltar(world);}
 else {
  const portal={assetId:old?.assetId??id,x,y,target:id,arcaneAltar:e.id,arcaneRotation:((e.rotation??0)%4+4)%4,
   label:"Enter "+altarName(e.id),paidRequired:memberAltars.has(e.id)||!!world.areaAt?.(x,y)?.memberOnly};
  world.portals.push(portal);
  const arrival=outdoorAltarArrival(portal);
  world.interiors[id]=makeArcaneAltarScene(world,e.id,portal,world.id,arrival);
  world.returnPoints[id]=arrival;
 }
 world.assetRevision=(world.assetRevision??0)+1;
 return true;
}

export function arcaneFocusNear(scene,player) {
 const trial=scene?.arcaneTrial,t=scene?.tileSize;
 if(!trial||!player||!t||Math.hypot(player.x/t-trial.center.x-.5,player.y/t-trial.center.y-.5)>1.18)return null;
 return {type:trial.type,label:"Craft at "+altarName(trial.type),paidRequired:!!scene.paidRequired};
}
export function arcaneLocatorTarget(world,player) {
 const type=player?.arcaneLocator;
 if(!typeOk(type))return null;
 const parkPortal=type==="law"?parkLawPortal(world):null,
  map=parkPortal?world.interiors[PARK_ID]:world, p=parkPortal??portalFor(world,type);
 return p?{x:(p.x+.5)*map.tileSize,y:(p.y+.5)*map.tileSize,tileX:p.x,tileY:p.y,mapId:map.id,type,label:altarName(type)}:null;
}
// Outside the park, measure to its entrance before measuring to its garden altar.
export function arcaneLocatorWaypoint(world,player,mapId=player?.mapId) {
 const dest=arcaneLocatorTarget(world,player);
 if(!dest||dest.mapId===mapId||dest.mapId!==PARK_ID||mapId!==world.id)return dest;
 const entry=world.portals?.find(p=>p.target===PARK_ID)??world.returnPoints?.[PARK_ID];
 return entry?{...dest,mapId:world.id,x:(entry.x+.5)*world.tileSize,y:(entry.y+.5)*world.tileSize,tileX:entry.x,tileY:entry.y,label:dest.label+" via Boardwalk"}:dest;
}
export function arcaneLocatorStatus(game) {
 const p=game.player;if(!typeOk(p?.arcaneLocator))return "";
 const world=game.world,dest=arcaneLocatorWaypoint(world,p);
 if(!dest||p.mapId!==dest.mapId)return "No signal";
 const map=p.mapId===world.id?world:world.interiors?.[p.mapId],t=map?.tileSize;
 if(!(t>0)||!Number.isFinite(p.x)||!Number.isFinite(p.y))return "No signal";
 const tiles=Math.round(Math.hypot(dest.x-p.x,dest.y-p.y)/t);
 return tiles+" "+(tiles===1?"tile":"tiles")+" away";
}
export function useArcaneLocator(game,itemId) {
 if(typeof itemId!=="string"||!itemId.startsWith("rune_locator_"))return false;
 const type=itemId.slice(13);if(!typeOk(type))return false;
 const p=game.player;if(!p)return false;
 p.arcaneLocator=p.arcaneLocator===type?null:type;
 if(!p.arcaneLocator)game.notify(altarName(type)+" locator off.");
 return true;
}

export function drawArcaneAltarPortal(add,portal,ground) {

 const color=themes[portal.arcaneAltar]?.[2];if(!color)return;
 const x=portal.x+.5,z=portal.y+.5,y=ground(x,z),yaw=(portal.arcaneRotation??0)*Math.PI/2;
 const wing=Number.isInteger(portal.essenceTrialWing)||portal.essenceTrialReturn;
 if(!portal.essenceTrialGate&&!portal.essenceTrialExit&&!wing)return drawAltarStone(add,{x,y,z,color,yaw,scale:1.02});
 const piece=(shape,c,dx,dy,w,h,d)=>add(shape,c,x+Math.cos(yaw)*dx,y+dy,z-Math.sin(yaw)*dx,w,h,d,yaw);
 if(wing){
  // Open arch, with no solid slab across the middle of the landing.
  const trim=[0xffa96d,0x76dccc,0xc69bff][portal.essenceTrialWing??portal.essenceTrialReturnFrom]??color;
  piece("box",trim,0,.005,1.23,.010,.17);
  for(const side of [-1,1]){
   piece("box",0x52475f,side*.67,1.08,.18,2.16,.25);
   piece("box",trim,side*.67,1.83,.19,.23,.27);
  }
  piece("box",0x52475f,0,2.24,1.51,.20,.25);
  piece("glow-box",trim,0,2.25,.38,.12,.27);
  return;
 }
 piece("cylinder",0x4a4757,0,.075,1.12,.15,1.12);
 piece("cylinder",color,0,.153,.87,.035,.87);
 for(const side of [-1,1]){
  piece("box",0x495161,side*.39,.66,.16,1.16,.24);
  piece("box",color,side*.39,1.17,.18,.17,.27);
 }
 piece("box",0x495161,0,1.34,1.01,.21,.28);
 piece("box",color,0,1.37,.64,.08,.30);
 piece("ball",color,0,1.66,.32,.34,.32);
}

export function drawArcaneTrial(add,trial,ground,near) {
 if(!trial)return;
 const {center,color,marks}=trial;
 for(const p of marks){
  const x=p.x+.5,z=p.y+.5;if(!near(x,z))continue;
  add("cylinder",color,x,ground(x,z)+.015,z,.45,.025,.45);
  add("cylinder",0xf4d8a4,x,ground(x,z)+.032,z,.19,.022,.19);
 }
 const x=center.x+.5,z=center.y+.5;if(!near(x,z))return;
 const y=ground(x,z);
 add("cylinder",0x464554,x,y+.13,z,1.68,.26,1.68);
 add("cylinder",color,x,y+.27,z,1.5,.065,1.5);
 drawAltarStone(add,{x,y:y+.26,z,color,scale:.82});
}
