import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadWorld} from "../rpg/script/world.js";
import {exteriorDoor} from "../rpg/script/building-access-3d.js";
import {reciprocalDoor} from "../rpg/script/house.js";
import {boundaryDoor,interiorShell} from "../rpg/script/interior-shell-3d.js";
import {matchedDoorFinish} from "../rpg/script/door-finish-3d.js";
import {buildingStyle,interiorStyle} from "../rpg/script/building-style-3d.js";
import {ThreeWorld} from "../rpg/script/world-view-3d.js";

test("every paired facade in the loaded world shares its visible door finish and width",async()=>{
 const oldFetch=globalThis.fetch,oldWarn=console.warn;
 globalThis.fetch=async url=>new Response(await readFile(new URL(url)));console.warn=()=>{};
 try{
  const world=await loadWorld({placements:false});
  const checked=[];
  for(const b of world.buildings){
   const entry=exteriorDoor(world,b),room=world.interiors[entry?.target],exit=room&&reciprocalDoor(world,world,entry,room);
   if(!exit||!boundaryDoor(room,exit))continue;
   const exterior=matchedDoorFinish(world,entry,world),interior=matchedDoorFinish(room,exit,world);
   assert.deepEqual(exterior,interior,room.id);
   const out=[],inside=[],style=buildingStyle(b);
   ThreeWorld.prototype.building.call({addHingedDoor:(p,d)=>out.push(d)},b.x+b.width/2,0,b.y+b.height/2,b.width,b.height,style[0],style[1],true,1,style,()=>{},entry,null,exterior);
   interiorShell(()=>{},room,interiorStyle(room),"first",()=>0,()=>false,(p,d)=>{if(p===exit)inside.push(d);},p=>matchedDoorFinish(room,p,world));
   for(const key of ["color","frame","metal","width","h"])assert.equal(out[0][key],inside[0][key],room.id+" "+key);
   checked.push(room.id);
  }
  for(const id of ["bank","house","forge","ikea","willowfin-computer-shop","willowfin-library"])assert.ok(checked.includes(id),id);
  assert.ok(checked.length>=13);
  console.log("Matched facade pairs:",checked.length);
 }finally{globalThis.fetch=oldFetch;console.warn=oldWarn;}
});

test("a room pair uses the same finish even if only one side declares metal",()=>{
 const a={id:"estate-room",portals:[]},b={id:"willowfin-library",portals:[]};
 const enter={target:b.id,roomDoor:true},exit={target:a.id,roomDoor:true,metal:true};
 a.portals.push(enter);b.portals.push(exit);
 const world={id:"outside",interiors:{[a.id]:a,[b.id]:b}};
 assert.deepEqual(matchedDoorFinish(a,enter,world),matchedDoorFinish(b,exit,world));
 assert.equal(matchedDoorFinish(a,enter,world).metal,true);
});

test("both broad faces of the hinged leaf carry identical detailing",()=>{
 const geometry=[];
 class Group{position={set(){}};}
 ThreeWorld.prototype.addHingedDoor.call({T:{Group},doorRoot:{add(){}},doorPanels:[],piece:(g,...p)=>geometry.push(p)},{},{h:1.58,width:.82,color:0x326b76,frame:0x315b66});
 const back=geometry.filter(p=>p[4]<0).map(p=>[...p.slice(0,4),-p[4],...p.slice(5)]);
 assert.deepEqual(geometry.filter(p=>p[4]>0),back);
 assert.equal(back.length,8);
});
