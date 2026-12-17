import test from "node:test";
import assert from "node:assert/strict";
import {hitMapMarker,localMapView,MapHUD} from "../rpg/script/maps.js";
import {DetailedWorldMap,WORLD_MAP_MAX_ZOOM} from "../rpg/script/detailed-world-map.js";
import {BUTTON,GamepadControls} from "../rpg/script/gamepad-controls.js";

test("map aim picks an icon first and can highlight an entire building footprint",()=>{
 const building={px:120,py:60,bounds:[80,30,160,90]},quest={px:115,py:36},hits=[building,quest];
 assert.equal(hitMapMarker(hits,{x:111,y:35},1,1),quest);
 assert.equal(hitMapMarker(hits,{x:155,y:78},1,1),building);
 assert.equal(hitMapMarker([quest],{x:130,y:38},.5,.5),quest);
 assert.equal(hitMapMarker([quest],{x:130,y:38},2,2),null);
});
test("local maps clamp the viewport and keep click/waypoint tile conversion aligned",()=>{
 assert.deepEqual(localMapView(400,200,{zoom:4,x:1,y:0}),{zoom:4,x:.875,y:.125,left:300,top:0});
 const map={canvas:{width:400,height:200},mapView:{zoom:4,x:1,y:0}};
 assert.deepEqual(MapHUD.prototype.localPoint.call(map,{x:160,y:120}),{x:340,y:30});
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

