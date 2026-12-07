import test from "node:test";
import assert from "node:assert/strict";
import {defaultRoom,setRoomTile,fillRoomWalls,validateRoom,availableArrival,defaultLinkArrival,reservedLinkArrivals,openRoomDesigner,roomGraph,applyRoomTemplate,applyRoomEntrance,roomDungeonScenes} from "../rpg/script/dev-rooms.js";
import {moveThroughPortal} from "../rpg/script/house.js";
const root=()=>({id:"outside",tileSize:48,items:{},monsters:{},interiors:{},returnPoints:{},portals:[],buildings:[],areaAt:()=>({memberOnly:false})});
function link(r,x,y,kind,target,arrival){setRoomTile(r,x,y,{down:"v",up:"^",door:"+"}[kind]);r.stairs.push({x,y,kind,target,arrival});}
const add=(w,r)=>applyRoomTemplate(w,{id:r.id,room:r});
test("painted path autofill uses chosen wall material and protects essential tiles",()=>{
 const r=defaultRoom(9,9,"path");
 for(let y=2;y<=6;y++)setRoomTile(r,4,y,"p");for(let x=2;x<=6;x++)setRoomTile(r,x,2,"p");
 setRoomTile(r,2,3,"1");fillRoomWalls(r,"b");
 assert.equal(r.tiles[2][3],"p");assert.equal(r.tiles[3][2],"1");assert.equal(r.tiles[1][1],"b");assert.equal(r.tiles[r.spawn.y][r.spawn.x],".");assert.equal(validateRoom(r,{}),"");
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

test("unlinked stair can be saved before another grid exists and remains inactive",()=>{
 const w=root(),a=defaultRoom(10,10,"draft-a");
 link(a,2,2,"down",null,undefined);
 assert.equal(validateRoom(a,{}),"");
 assert.ok(add(w,a));
 assert.equal(roomGraph(w.roomTemplates,a.id).edges.length,0);
 assert.ok(applyRoomEntrance(w,w,{uid:"draft",id:a.id,action:"place",x:1,y:1,dungeon:false},()=>""));
 assert.equal(w.interiors["dev-room-draft"].portals.length,1);
 assert.equal(w.interiors["dev-room-draft"].roomTerrain.get("2,2"),".");
 const b=defaultRoom(10,10,"draft-b");assert.ok(add(w,b));
 a.stairs[0].target=b.id;a.stairs[0].arrival={x:2,y:2};
 assert.ok(add(w,a));assert.equal(w.interiors["dev-room-draft"].portals.filter(p=>p.roomStair).length,1);
});
test("two stairs into one grid reserve separate arrivals and return to their own source tiles",()=>{
 const w=root(),a=defaultRoom(10,10,"multi-a"),b=defaultRoom(10,10,"multi-b"),c=defaultRoom(10,10,"multi-c");
 assert.ok(add(w,b));assert.ok(add(w,c));
 link(a,2,2,"down",b.id,{x:3,y:3});
 const draft=new Map(w.roomTemplates);draft.set(a.id,a);
 const reserved=reservedLinkArrivals(draft,b.id,a.id,{x:3,y:3});
 assert.deepEqual(reserved,[{x:3,y:3}]);assert.equal(availableArrival(b,{x:3,y:3},reserved),false);
 const arrival=defaultLinkArrival(b,{x:3,y:3},reserved);assert.notDeepEqual(arrival,{x:3,y:3});
 link(a,3,3,"down",b.id,arrival);assert.ok(add(w,a));
 assert.deepEqual(reservedLinkArrivals(w.roomTemplates,b.id,a.id,{x:2,y:2}),[arrival]);
 assert.equal(reservedLinkArrivals(w.roomTemplates,b.id,c.id,{x:2,y:2}).length,2);
 assert.ok(applyRoomEntrance(w,w,{uid:"multi",id:a.id,action:"place",x:1,y:1,dungeon:false},()=>""));
 const A=w.interiors["dev-room-multi"],B=w.interiors["dev-room-multi-grid-multi-b"];
 assert.equal(Object.keys(w.interiors).length,2);
 for(const p of A.portals.filter(p=>p.roomStair==="down")){
  const back=B.portals.find(q=>q.x===p.arrival.x&&q.y===p.arrival.y);
  assert.equal(back.target,A.id);assert.deepEqual(back.arrival,{x:p.x,y:p.y});
 }
});

test("auto-fill only changes empty interior tiles and preserves existing walls, water, passages and objects",()=>{
 const r=defaultRoom(12,12,"fill-safe");
 setRoomTile(r,1,1,"b");setRoomTile(r,2,1,"1");setRoomTile(r,3,1,"p");
 setRoomTile(r,0,3,"b");link(r,4,1,"down",null,undefined);
 link(r,5,1,"door","other",{x:3,y:3});
 r.props.push({x:6,y:1,type:"mine-cart"});r.enemies.push({x:7,y:1,monster:"slime"});
 const arrivals=[{x:8,y:1}],before=structuredClone(r);
 fillRoomWalls(r,"b",arrivals);
 for(const p of [{x:0,y:3},{x:1,y:1},{x:2,y:1},{x:3,y:1},{x:4,y:1},{x:5,y:1},{x:6,y:1},{x:7,y:1},{x:8,y:1},r.spawn,r.exit,{x:0,y:0}])assert.equal(r.tiles[p.y][p.x],before.tiles[p.y][p.x]);
 assert.equal(r.tiles[3][3],"b");assert.deepEqual(r.stairs,before.stairs);assert.deepEqual(r.props,before.props);assert.deepEqual(r.enemies,before.enemies);
 fillRoomWalls(r,"#");assert.equal(r.tiles[3][3],"b");
});
test("pointer press opens existing staircase link panel even with the wall brush selected",()=>{
 class Element {
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.listeners={};this._value=undefined;this.textContent="";}
  get value(){return this._value??this.children[0]?.value??"";}
  set value(v){this._value=v;}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node);}}
  insertBefore(node,ref){node.parent=this;this.children.splice(this.children.indexOf(ref),0,node);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}
  replaceChildren(){this.children=[];}
  addEventListener(name,fn){this.listeners[name]=fn;}
  showModal(){}
  close(){this.listeners.close?.();}
  scrollIntoView(){}
  setPointerCapture(){}
  getContext(){return {fillRect(){},fillText(){}};}
  getBoundingClientRect(){return {left:0,top:0,width:this.width,height:this.height};}
 }
 const previous=globalThis.document;
 const body=new Element("body");globalThis.document={body,createElement:tag=>new Element(tag)};
 try{
  const w=root(),a=defaultRoom(10,10,"click-a"),b=defaultRoom(10,10,"click-b");
  link(a,2,2,"down",null,undefined);assert.ok(add(w,a));assert.ok(add(w,b));
  openRoomDesigner(w,r=>add(w,r));
  const dialog=body.children[0],tools=dialog.children[0],canvas=dialog.children.find(n=>n.tag==="canvas"),saved=tools.children[0];
  saved.value=a.id;saved.onchange();
  const press=(x,y)=>canvas.listeners.pointerdown({button:0,pointerId:1,clientX:x*16+8,clientY:y*16+8,preventDefault(){}});
  press(2,2);
  let panel=dialog.children.find(n=>n.tag==="section");assert.ok(panel);assert.match(panel.children[0].textContent,/Link down/);
  const target=panel.children.find(n=>n.tag==="select");target.value=b.id;target.onchange();
  panel.children.find(n=>n.textContent==="Link grids").onclick();
  assert.equal(dialog.children.some(n=>n.tag==="section"),false);
  tools.children.find(n=>n.textContent==="Save grid / keep editing").onclick();
  assert.equal(w.roomTemplates.get(a.id).stairs[0].target,b.id);
  press(2,2);panel=dialog.children.find(n=>n.tag==="section");assert.ok(panel);
  assert.equal(panel.children.find(n=>n.tag==="select").value,b.id);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
