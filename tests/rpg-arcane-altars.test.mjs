import {airGapAt} from "../rpg/script/air-ruin-floor.js";
import {altarLocatorRequirement} from "../rpg/script/arcane-catalog.js";
import test from "node:test";
import assert from "node:assert/strict";
import {ARCANE_ALTAR_TYPES,arcaneAltarCatalogue,arcaneFocusNear,arcaneLocatorTarget,arcaneLocatorStatus,arcaneLocatorWaypoint,useArcaneLocator,installThemeParkLawAltar} from "../rpg/script/arcane-altars.js";
import {assetAt,assetCatalogue,applyAssetEdit,placementCheck} from "../rpg/script/world-assets.js";
import {portalNear,moveThroughPortal,isTravelDoor} from "../rpg/script/house.js";
import {canOccupy} from "../rpg/script/world.js";

const world=()=>({id:"outside",tileSize:48,tiles:Array.from({length:42},()=>"G".repeat(42)),width:42,height:42,buildings:[],portals:[],objects:[],enemySpawns:[],interiors:{},items:{},returnPoints:{},trees:new Map(),rocks:new Map(),areaAt:()=>({x:40,y:40,memberOnly:false}),streamGroundTile:()=>"G",elevationAt:()=>0});
const edit=(id,x=5,y=5)=>({kind:"arcane-altar",id,x,y,uid:"first-"+id,action:"place"});

test("dev catalog supports all fifteen altars; replay rejects duplicate/invalid placement and honors move/remove",()=>{
 const w=world(),e=edit("air");
 assert.equal(arcaneAltarCatalogue().items.length,15);
 assert.equal(assetCatalogue(w).find(c=>c.name==="Arcane Altars").items.length,15);
 assert.equal(placementCheck(w,e,5,5),"");
 assert.equal(applyAssetEdit(w,e),true);
 assert.equal(applyAssetEdit(w,{...e,id:"bad"}),false);
 assert.equal(applyAssetEdit(w,{...e,x:6,uid:"duplicate"}),false);
 assert.equal(applyAssetEdit(w,edit("water")),false);
 const picked=assetAt(w,5,5);
 assert.equal(picked.id,"air");
 assert.equal(applyAssetEdit(w,{...e,uid:"move",action:"move",x:7,y:8,source:picked.source}),true);
 assert.equal(w.portals.length,1);
 assert.equal(w.portals[0].x,7);
 assert.equal(w.interiors[w.portals[0].target].portals[0].arrival.y,8);
 assert.equal(applyAssetEdit(w,{...e,uid:"remove",action:"remove",source:picked.source}),true);
 assert.equal(w.portals.length,0);
 assert.equal(Object.keys(w.interiors).length,0);
 assert.equal(applyAssetEdit(w,e),true);
});

test("all trials have unique routes and usable exits; only Air requires a jump",()=>{
 const w=world(),geometries=new Set(),members=new Set(["astral","blood","arcana","axorune"]);
 ARCANE_ALTAR_TYPES.forEach((type,i)=>{
  const x=4+i*2,y=5;assert.equal(applyAssetEdit(w,edit(type,x,y)),true);
  const p={mapId:"outside",x:(x+.5)*48,y:(y+.5)*48,radius:11,facing:"up",paidMembership:false};
  const gate=portalNear(w,p);assert.equal(gate.arcaneAltar,type);
  assert.equal(isTravelDoor(w,gate,w),false);
  const locator="rune_locator_"+type;
  const carried={count:id=>id===locator?1:0};
  if(members.has(type)){assert.equal(moveThroughPortal(w,p,gate,{inventory:carried}),w);p.paidMembership=true;}
  assert.match(altarLocatorRequirement(gate,{count:id=>id==="rune_locator_wrong"?1:0}),/Altar Locator/);
  assert.equal(moveThroughPortal(w,p,gate),w,"an empty inventory must not enter");
  assert.equal(moveThroughPortal(w,p,gate,{inventory:{count:id=>Number(id==="rune_"+type)}}),w,"a rune is not a locator");
  assert.equal(altarLocatorRequirement(gate,carried),"");
  const room=moveThroughPortal(w,p,gate,{inventory:carried});assert.notEqual(room,w);
  assert.equal(carried.count(locator),1);
  assert.equal(room.paidRequired,members.has(type));
  const layout=room.tiles.join("\n");assert.equal(geometries.has(layout),false);geometries.add(layout);
  assert.equal(arcaneFocusNear(room,p),null);
  const queue=[room.spawn],visited=new Set();
  let reached=false;
  for(let index=0;index<queue.length;index++){
   const q=queue[index],k=q.x+","+q.y;
   if(visited.has(k)||room.tiles[q.y]?.[q.x]!=="."||!canOccupy(room,(q.x+.5)*48,(q.y+.5)*48,p.radius)||type==="air"&&airGapAt(q.x+.5,q.y+.5))continue;
   visited.add(k);
   if(arcaneFocusNear(room,{...p,x:(q.x+.5)*48,y:(q.y+.5)*48})?.type===type){reached=true;break;}
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push({x:q.x+dx,y:q.y+dy});
  }
  assert.equal(reached,type!=="air",type+" pedestrian route");
  const exit=room.portals[0];p.x=(exit.x+.5)*48;p.y=(exit.y+.5)*48;
  assert.equal(portalNear(room,p),exit);
  assert.equal(moveThroughPortal(w,p,exit),w);assert.equal(p.x,(x+.5)*48);
 });
});

test("locator reports distance without bearing, pin coordinates or room names",()=>{
 const w=world(),notices=[],p={mapId:"outside",x:1.5*48,y:5.5*48};
 const game={world:w,player:p,notify:m=>notices.push(m)};
 assert.equal(useArcaneLocator(game,"rune_locator_air"),true);
 assert.equal(arcaneLocatorStatus(game),"No signal");assert.equal(notices.length,0);
 assert.equal(applyAssetEdit(w,edit("air")),true);
 assert.deepEqual(arcaneLocatorTarget(w,p),{x:264,y:264,tileX:5,tileY:5,mapId:"outside",type:"air",label:"Air Altar"});
 assert.equal(arcaneLocatorStatus(game),"4 tiles away");
 p.x=9.5*48;assert.equal(arcaneLocatorStatus(game),"4 tiles away");
 p.x=4.5*48;assert.equal(arcaneLocatorStatus(game),"1 tile away");
 p.x=5.5*48;assert.equal(arcaneLocatorStatus(game),"0 tiles away");
 p.mapId="house";assert.equal(arcaneLocatorStatus(game),"No signal");
 assert.equal(useArcaneLocator(game,"rune_locator_air"),true);
 assert.equal(arcaneLocatorTarget(w,p),null);assert.equal(arcaneLocatorStatus(game),"");
});

test("the Boardwalk garden Law Altar is unique and the locator leads through the entrance",()=>{
 const w=world(),park={...world(),id:"starlight-boardwalk",width:42,height:75,tiles:Array.from({length:75},()=>".".repeat(42)),spawn:{x:13,y:1}};
 w.interiors[park.id]=park;w.portals.push({x:6,y:8,target:park.id});
 assert.equal(installThemeParkLawAltar(w),true);
 assert.equal(installThemeParkLawAltar(w),false);
 assert.equal(applyAssetEdit(w,edit("law",2,3)),false);
 const p={mapId:"outside",arcaneLocator:"law",x:6.5*48,y:5.5*48,paidMembership:false};
 assert.equal(arcaneLocatorTarget(w,p).mapId,park.id);
 assert.equal(arcaneLocatorWaypoint(w,p).mapId,w.id);
 assert.equal(arcaneLocatorWaypoint(w,p).tileX,6);
 assert.equal(arcaneLocatorStatus({world:w,player:p}),"3 tiles away");
 moveThroughPortal(w,p,w.portals[0]);
 assert.equal(arcaneLocatorWaypoint(w,p).tileY,68);assert.match(arcaneLocatorStatus({world:w,player:p}),/^\d+ tiles? away$/);
 assert.equal(moveThroughPortal(w,p,park.portals[0]),park);
 const trial=moveThroughPortal(w,p,park.portals[0],{inventory:{count:id=>Number(id==="rune_locator_law")}});
 assert.equal(trial.arcaneTrial.type,"law");
 assert.equal(moveThroughPortal(w,p,trial.portals[0]),park);
 assert.equal(p.y,69.5*48);
});

test("locator HUD is a standalone top banner, not an icon in either map",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=path=>readFile(new URL("../rpg/"+path,import.meta.url),"utf8");
 const [entry,style,maps]=await Promise.all([read("index.html"),read("styles/arcane-hud.css"),read("script/maps.js")]);
 assert.match(entry,/<output id="rpg-arcane-locator"[^>]*hidden><\/output>/);
 assert.equal((entry.match(/id="rpg-arcane-locator"/g)??[]).length,1);
 assert.match(style,/#rpg-arcane-locator\{[^}]*top:[^}]*font:800/s);
 assert.doesNotMatch(maps,/arcaneLocator(?:Waypoint|Target)/);
 assert.match(maps,/drawHomeArrow/);
});
