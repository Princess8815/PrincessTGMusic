
import test from "node:test";
import assert from "node:assert/strict";
import {SIZE,areaInfo} from "../rpg/script/world-atlas.js";
import {MAP_STATES,mapArea,isOpenOcean,stateAt,mapTowns} from "../rpg/script/world-map-geography.js";
import {DetailedWorldMap} from "../rpg/script/detailed-world-map.js";

test("states cover the existing land only, without changing terrain or access",()=>{
 const ids=new Set();
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const a=areaInfo(x,y),state=stateAt(x+.5,y+.5);
  assert.deepEqual(mapArea(x,y),a);
  assert.equal(Boolean(state),!["w","h"].includes(a.terrain));
  if(state)ids.add(state.id);
 }
 assert.equal(ids.size,6);
 for(const s of MAP_STATES)assert.equal(stateAt(...s.label),s);
 assert.equal(isOpenOcean(0,0),true);
 assert.equal(isOpenOcean(48,50),false); // Willowfin's enclosed southwest water.
 assert.equal(isOpenOcean(49,49),false);
});

test("directory labels each existing town footprint once, with the actual state and access flags",()=>{
 const towns=mapTowns({city:{x:42,y:-36},portals:[{target:"townhall",x:42,y:32}]});
 assert.equal(towns.length,10);
 assert.equal(new Set(towns.map(t=>t.name)).size,10);
 assert.equal(towns.find(t=>t.name==="Silverfin City").area.name,"Silverfin City");
 assert.equal(towns.find(t=>t.name==="Willowfin Village").x,42.5);
 assert.equal(towns.find(t=>t.name==="Briarbridge").area.reserved,true);
 assert.equal(towns.find(t=>t.name==="Sunshore Gate").area.memberOnly,true);
 assert.equal(towns.find(t=>t.name==="Southwatch").state.id,"southwatch");
 assert.ok(towns.every(t=>t.state&&t.area.terrain!=="w"));
});

test("choosing a town focuses the atlas, not teleporting or changing a waypoint",()=>{
 const town=mapTowns({}).find(t=>t.name==="Frostway");
 const calls=[],hud={game:{player:{x:99,y:42}},landButton:{},selection:{},setMarkerSettings:on=>calls.push(on)};
 hud.controllerAim={x:.3,y:.1};
 const map={hud,canvas:{focus:()=>calls.push("focus")},draw:()=>calls.push("draw")};
 DetailedWorldMap.prototype.findTown.call(map,town);
 assert.equal(map.cx,town.atlasX);
 assert.equal(map.cy,town.atlasY);
 assert.deepEqual(hud.controllerAim,{x:.5,y:.5});
 assert.match(hud.selection.textContent,/Frostway State/);
 assert.deepEqual(hud.game.player,{x:99,y:42});
 assert.deepEqual(calls,[false,"focus","draw"]);
});
