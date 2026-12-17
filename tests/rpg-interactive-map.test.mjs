import test from "node:test";
import assert from "node:assert/strict";
import {hitMapMarker,MapHUD} from "../rpg/script/maps.js";
import {DetailedWorldMap,WORLD_MAP_MAX_ZOOM,WORLD_MAP_OPEN_ZOOM,worldMapPlayer,outdoorMonsterTiles} from "../rpg/script/detailed-world-map.js";
import {BUTTON,GamepadControls} from "../rpg/script/gamepad-controls.js";

test("map aim picks an icon first and can highlight an entire building footprint",()=>{
 const building={px:120,py:60,bounds:[80,30,160,90]},quest={px:115,py:36},hits=[building,quest];
 assert.equal(hitMapMarker(hits,{x:111,y:35},1,1),quest);
 assert.equal(hitMapMarker(hits,{x:155,y:78},1,1),building);
 assert.equal(hitMapMarker([quest],{x:130,y:38},.5,.5),quest);
 assert.equal(hitMapMarker([quest],{x:130,y:38},2,2),null);
});
test("opening the world map centers on the actual player, not their tile midpoint",()=>{
 const world={id:"outside",tileSize:32};
 const game={scene:world,world,player:{mapId:"outside",x:48,y:70}};
 assert.deepEqual(worldMapPlayer(game),{x:1.5,y:70/32,detail:"Outside"});
 const map={hud:{game},zoom:1,cx:48,cy:48};
 DetailedWorldMap.prototype.centerOnPlayer.call(map);
 assert.equal(map.zoom,WORLD_MAP_OPEN_ZOOM);
 assert.ok(map.cx>48&&map.cy>48);
});
test("monster tiles group living enemies and omit harmless animals and dummies",()=>{
 const w={tileSize:32,enemies:[{x:35,y:39,hp:1,def:{name:"Slime"},level:1},{x:48,y:44,hp:4,def:{name:"Slime"}},{x:35,y:77,hp:0},{x:36,y:73,hp:3,dummy:true},{x:33,y:76,hp:1,def:{appearance:"cow"}},{x:61,y:61,hp:4,burrow:{}}]};
 assert.deepEqual(outdoorMonsterTiles(w,{x:0,y:0,width:4,height:4}),[{x:1,y:1,monsters:["Slime (Lv 1)","Slime"]}]);
});
test("safe zones are selected by their boundary and never steal an overlapping point marker",()=>{
 const zone={type:"safe",bounds:[4,5,91,95]},quest={type:"quest",px:24,py:25};
 assert.equal(hitMapMarker([zone,quest],{x:24,y:25}),quest);
 assert.equal(hitMapMarker([zone,quest],{x:81,y:77}),zone);
 assert.equal(hitMapMarker([zone,quest],{x:92,y:77}),null);
});
test("staff tile selection bypasses markers but cannot be used after staff access is removed",()=>{
 const hud={adminTiles:true,game:{developer:{allowed:false}}};
 Object.defineProperty(hud,"adminTileMode",Object.getOwnPropertyDescriptor(MapHUD.prototype,"adminTileMode"));
 assert.equal(MapHUD.prototype.pickAdminTile.call(hud,{x:10,y:10}),false);
 hud.game.developer.allowed=true;
 hud.adminTileAt=()=>({x:8.5,y:8.5});
 hud.game.world={id:"outside",tileSize:32};
 hud.landButton={};hud.selection={};hud.detail={draw(){}};
 assert.equal(MapHUD.prototype.pickAdminTile.call(hud,{x:10,y:10}),true);
 assert.deepEqual(hud.adminTile,{x:8.5,y:8.5});
 assert.match(hud.selection.textContent,/Global tile 8,8/);
});
test("world zoom holds a point under the cursor and allows individual-tile closeups",()=>{
 const m={canvas:{width:1440,height:720},cx:49,cy:49,s:720/96*55,zoom:55,draw(){this.s=720/96*this.zoom;}};
 const pos={x:835,y:255};
 const before=DetailedWorldMap.prototype.atlasPoint.call(m,pos);
 DetailedWorldMap.prototype.scale.call(m,100,pos);
 const after=DetailedWorldMap.prototype.atlasPoint.call(m,pos);
 assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<1e-8);
 assert.equal(m.zoom,WORLD_MAP_MAX_ZOOM);
 assert.ok(m.s/24>=120);
});
test("map controller directly enters the cursor, opens details, drops waypoints, and zooms with triggers",()=>{
 const calls=[],panel={hidden:true,querySelector(){return "filter";}},canvas={width:800,height:600,getBoundingClientRect(){return {width:800,height:600};}};
 const hud={canvas,markerPanel:panel,hint:{},mode:"world",mapView:{zoom:1},pointFor:p=>p,refreshMapAim(){},
  zoomMap:f=>calls.push(f>1?"in":"out"),dropWaypoint:()=>calls.push("waypoint"),inspectPoint:()=>calls.push("details"),
  setMarkerSettings(open){panel.hidden=!open;calls.push(open?"settings":"map");}};
 const pad={game:{mapHUD:hud},help:{},setFocus(e){this.focus=e;}};
 const press=k=>{const down=Array.from({length:16},(_,i)=>i===BUTTON[k]);GamepadControls.prototype.mapControls.call(pad,{},padLabels,500,.05,i=>down[i],down,0,0,0,0,0,0);};
 const padLabels={a:"A",b:"B",x:"X",y:"Y",lb:"LB",rb:"RB",lt:"LT",rt:"RT"};
 press("a");press("y");press("rt");press("lt");press("x");press("b");
 assert.equal(pad.focus,canvas);
 assert.deepEqual(calls,["details","waypoint","in","out","settings","map"]);
});


test("when the map fits, left stick aims instead of trying to pan",()=>{
 const canvas={width:800,height:480,getBoundingClientRect(){return this;}};
 const detail={canvas,s:4.7,fitsViewport:DetailedWorldMap.prototype.fitsViewport};
 const pans=[],hud={canvas,detail,markerPanel:{hidden:true},hint:{},pointFor:p=>p,refreshMapAim(){},panMap:(...args)=>pans.push(args)};
 const pad={game:{mapHUD:hud},help:{},focus:canvas};
 const tick=(x,y,cx=0,cy=0,dx=0,dy=0)=>GamepadControls.prototype.mapControls.call(pad,{}, {a:"A",b:"B",x:"X",y:"Y",lt:"LT",rt:"RT"},100,.05,()=>false,[],x,y,cx,cy,dx,dy);
 tick(1,-1);
 assert.ok(hud.controllerAim.x>.5&&hud.controllerAim.y<.5);
 assert.equal(pans.length,0);
 const start={...hud.controllerAim};
 tick(0,-1,1,0);
 assert.ok(hud.controllerAim.x>start.x);assert.equal(hud.controllerAim.y,start.y);
 detail.s=6;
 const aimed={...hud.controllerAim};
 tick(1,-1);
 assert.deepEqual(hud.controllerAim,aimed);assert.equal(pans.length,1);
 tick(1,0,0,0,-1,0);
 assert.ok(hud.controllerAim.x<aimed.x);assert.equal(pans.length,1);
});

test("marker settings move through adjacent rows, even with sparse rows above the filters",()=>{
 const previous=[globalThis.HTMLElement,globalThis.getComputedStyle];
 class Element{
  constructor(left,top,right,bottom){this.rect={left,top,right,bottom};}
  getBoundingClientRect(){return this.rect;}
  getClientRects(){return [this.rect];}
  getAttribute(){return null;}
  closest(selector){return selector==="label"?this.label??null:null;}
 }
 globalThis.HTMLElement=Element;
 globalThis.getComputedStyle=()=>({visibility:"visible"});
 try{
  const zoom=new Element(5,2,50,32),admin=new Element(5,40,175,70),directory=new Element(5,78,140,108);
  const towns=new Element(12,123,22,133),states=new Element(210,123,220,133);
  towns.label=new Element(5,113,198,143);states.label=new Element(200,113,400,143);
  const items=[zoom,admin,directory,towns,states];
  const markerPanel={hidden:false,querySelectorAll:()=>items},hud={canvas:{},hint:{},markerPanel};
  const pad={game:{mapHUD:hud},help:{},focus:states,setFocus(e){this.focus=e;}};
  let now=0;
  const move=(x,y)=>{for(const [ax,ay] of [[0,0],[x,y]])GamepadControls.prototype.mapControls.call(pad,{}, {a:"A",b:"B",x:"X"},now+=200,.05,()=>false,[],ax,ay,0,0,0,0);};
  move(0,-1);assert.equal(pad.focus,directory);
  move(0,-1);assert.equal(pad.focus,admin);
  move(0,-1);assert.equal(pad.focus,zoom);
  pad.focus=towns;
  move(-1,0);assert.equal(pad.focus,towns);
  move(1,0);assert.equal(pad.focus,states);
 }finally{
  for(const [i,key] of ["HTMLElement","getComputedStyle"].entries())if(previous[i]===undefined)delete globalThis[key];else globalThis[key]=previous[i];
 }
});

test("map bumpers change tabs except while using the safe-area selector on the canvas",()=>{
 const calls=[],panel={hidden:true},canvas={width:800,height:480,getBoundingClientRect(){return this;}};
 const hud={canvas,markerPanel:panel,hint:{},pointFor:p=>p,refreshMapAim(){},stageSafeArea:mark=>calls.push(mark)};
 const pad={game:{mapHUD:hud},help:{},focus:canvas,openPanel:id=>calls.push(id)};
 const press=k=>GamepadControls.prototype.mapControls.call(pad,{}, {a:"A",b:"B",x:"X",y:"Y",lb:"LB",rb:"RB",lt:"LT",rt:"RT"},100,.05,i=>i===BUTTON[k],[],0,0,0,0,0,0);
 press("rb");press("lb");
 hud.adminTileMode=true;press("rb");press("lb");
 panel.hidden=false;press("rb");
 assert.deepEqual(calls,["inventory-dialog","options-dialog",true,false,"inventory-dialog"]);
});
