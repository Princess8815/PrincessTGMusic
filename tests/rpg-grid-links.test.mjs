import test from "node:test";
import assert from "node:assert/strict";
import {defaultRoom,setRoomTile,fillRoomWalls,validateRoom,availableArrival,defaultLinkArrival,roomGraph,applyRoomTemplate,applyRoomEntrance,roomDungeonScenes} from "../rpg/script/dev-rooms.js";
import {moveThroughPortal} from "../rpg/script/house.js";
const root=()=>({id:"outside",tileSize:48,items:{},monsters:{},interiors:{},returnPoints:{},portals:[],buildings:[],areaAt:()=>({memberOnly:false})});
function link(r,x,y,kind,target,arrival){setRoomTile(r,x,y,{down:"v",up:"^",door:"+"}[kind]);r.stairs.push({x,y,kind,target,arrival});}
const add=(w,r)=>applyRoomTemplate(w,{id:r.id,room:r});
test("painted path autofill uses chosen wall material and protects essential tiles",()=>{
 const r=defaultRoom(9,9,"path");
 for(let y=2;y<=6;y++)setRoomTile(r,4,y,"p");for(let x=2;x<=6;x++)setRoomTile(r,x,2,"p");
 setRoomTile(r,2,3,"1");fillRoomWalls(r,"b");
 assert.equal(r.tiles[2][3],"p");assert.equal(r.tiles[3][2],"b");assert.equal(r.tiles[1][1],"b");assert.equal(r.tiles[r.spawn.y][r.spawn.x],".");assert.equal(validateRoom(r,{}),"");
 setRoomTile(r,3,3,".");assert.equal(r.tiles[3][3],".");assert.equal(validateRoom(r,{}),"");
});
test("link arrival defaults to matching free tile and selects nearest safe fallback",()=>{
 const r=defaultRoom(9,9,"target");assert.deepEqual(defaultLinkArrival(r,{x:3,y:3}),{x:3,y:3});
 setRoomTile(r,3,3,"b");const p=defaultLinkArrival(r,{x:3,y:3});assert.ok(availableArrival(r,p));assert.equal(Math.abs(p.x-3)+Math.abs(p.y-3),1);
 assert.equal(availableArrival(r,r.exit),false);assert.equal(availableArrival(r,r.spawn),false);
});
test("mixed grid links generate reciprocal portals and support cycles without duplicating grids",()=>{
 const w=root(),a=defaultRoom(10,10,"a"),b=defaultRoom(10,10,"b"),c=defaultRoom(10,10,"c");
 assert.ok(add(w,a));assert.ok(add(w,b));assert.ok(add(w,c));
 link(a,2,2,"down","b",{x:3,y:3});assert.ok(add(w,a));
 link(b,4,4,"door","c",{x:4,y:4});assert.ok(add(w,b));
 link(c,5,5,"up","a",{x:6,y:6});assert.ok(add(w,c));
 const graph=roomGraph(w.roomTemplates,"a");assert.equal(graph.rooms.size,3);assert.equal(graph.edges.length,3);
 assert.ok(applyRoomEntrance(w,w,{uid:"net",id:"a",action:"place",x:1,y:1,dungeon:false},()=>""));
 const A=w.interiors["dev-room-net"],B=w.interiors["dev-room-net-grid-b"],C=w.interiors["dev-room-net-grid-c"];
 assert.equal(Object.keys(w.interiors).length,3);
 const down=A.portals.find(p=>p.roomStair==="down"&&p.target===B.id);assert.deepEqual(down.arrival,{x:3,y:3});
 const up=B.portals.find(p=>p.roomStair==="up");assert.deepEqual([up.x,up.y],[3,3]);assert.deepEqual(up.arrival,{x:2,y:2});
 assert.ok(B.portals.some(p=>p.roomDoor&&p.target===C.id));assert.ok(C.portals.some(p=>p.roomDoor&&p.target===B.id));
 assert.ok(C.portals.some(p=>p.roomStair==="up"&&p.target===A.id));assert.equal(A.roomTerrain.get("6,6"),"v");
 const player={mapId:A.id,paidMembership:true};moveThroughPortal(w,player,down);assert.equal(player.mapId,B.id);assert.equal(player.x,3.5*48);moveThroughPortal(w,player,up);assert.equal(player.mapId,A.id);assert.equal(player.x,2.5*48);
 const edited=structuredClone(a);edited.stairs[0].arrival={x:3,y:4};assert.ok(add(w,edited));assert.deepEqual(w.interiors[A.id].portals.find(p=>p.target===B.id).arrival,{x:3,y:4});
 assert.ok(applyRoomEntrance(w,w,{uid:"remove",id:"a",source:"room-entry:net",action:"remove"},()=>""));assert.equal(Object.keys(w.interiors).length,0);
});
test("invalid arrival and colliding return portals are rejected without changing saved templates",()=>{
 const w=root(),a=defaultRoom(10,10,"a"),b=defaultRoom(10,10,"b");assert.ok(add(w,b));assert.ok(add(w,a));
 link(a,2,2,"down","b",{x:0,y:0});assert.equal(add(w,a),false);assert.equal(w.roomTemplates.get("a").stairs.length,0);
 a.stairs[0].arrival={x:3,y:3};link(a,2,3,"door","b",{x:3,y:3});assert.equal(add(w,a),false);
 a.stairs[1].arrival={x:4,y:4};assert.ok(add(w,a));const blocked=structuredClone(b);setRoomTile(blocked,3,3,"#");assert.equal(add(w,blocked),false);assert.equal(w.roomTemplates.get("b").tiles[3][3],".");
});
