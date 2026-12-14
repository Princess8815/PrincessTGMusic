import test from "node:test";
import assert from "node:assert/strict";
import {addThemePark,createThemePark,THEME_PARK,PARK_SIZE,PARK_ENTRY,PARK_EXIT,PARK_OUTSIDE_GATE,PARK_OUTSIDE_RETURN,PARK_RIDE_PLOTS,PARK_MIDWAY_BOOTHS,LAW_GARDEN_TILE,themeParkTrailPath} from "../rpg/script/theme-park-world.js";
import {areaAtGlobal,elevationAtGlobal,sampleTile,toAtlasAxis,HOME_X,HOME_Y} from "../rpg/script/expedition.js";
import {access} from "../rpg/script/world-atlas.js";
import {slopeAt,groundHeight} from "../rpg/script/landscape-3d.js";
import {canOccupy,terrainAt} from "../rpg/script/world.js";
import {WALK_GRADE} from "../rpg/script/slope-physics.js";
import {moveThroughPortal,portalNear,portalMembershipAllowed} from "../rpg/script/house.js";
import {CITY,addNorthernCity,cityTile} from "../rpg/script/northern-city.js";

const tileKey=(x,y)=>x+","+y;
const testWorld=()=>{
 const w={id:"outside",tileSize:32,interiors:{},returnPoints:{},objects:[],portals:[],buildings:[],regions:[],tiles:[],elevationAt:elevationAtGlobal};
 w.visualTile=(x,z)=>w.combatTerrain?.get(tileKey(x,z))??cityTile(x,z)??sampleTile(toAtlasAxis(x+.5,HOME_X),toAtlasAxis(z+.5,HOME_Y),{});
 w.accessTile=(x,z)=>!access(areaAtGlobal(x+.5,z+.5),{paidMembership:false});
 addNorthernCity(w);
 return w;
};
const occupied=(w,x,z)=>canOccupy(w,x*w.tileSize,z*w.tileSize,10);
function walkable(w,start){
 const queue=[start],seen=new Set();
 for(let i=0;i<queue.length;i++){
  const [x,z]=queue[i],k=tileKey(x,z);
  if(seen.has(k)||!occupied(w,x+.5,z+.5))continue;
  seen.add(k);queue.push([x-1,z],[x+1,z],[x,z+1],[x,z-1]);
 }
 return seen;
}
const near=(seen,x,z)=>[[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dz])=>seen.has(tileKey(x+dx,z+dz)));

test("the outside route from Silverfin is public, gentle and matches the city path surface if authored",()=>{
 const w=testWorld();const park=addThemePark(w);
 assert.equal(addThemePark(w),park);
 assert.equal(w.portals.length,1);
 const lanes=[[31,23,-36],[23,12,-38]];
 for(const [high,low,z] of lanes)for(let x=low;x<=high;x++){
  assert.ok(occupied(w,x+.5,z+.5)||x===PARK_OUTSIDE_GATE.x);
  assert.match(w.visualTile(x,z),/P/);
  assert.ok(slopeAt((a,b)=>groundHeight(w,a,b),x+.5,z+.5).grade<WALK_GRADE);
 }
 for(let z=-38;z<=-36;z++)assert.ok(occupied(w,23.5,z+.5));
 assert.ok(CITY.x>31);
 assert.equal(themeParkTrailPath(w,14,-38).id,"gravel");
 w.assetPaths=new Map([["31,-36",{id:"cobble",rotation:0}],["18,-38",{id:"brick",rotation:3}]]);
 assert.equal(themeParkTrailPath(w,14,-38).id,"cobble");
 assert.equal(themeParkTrailPath(w,18,-38).id,"brick");
 const [portal]=w.portals,pl={mapId:"outside",x:(portal.x+.5+.7)*32,y:(portal.y+.5)*32,facing:"left"};
 assert.equal(portalNear(w,pl),portal);assert.ok(portalMembershipAllowed(w,pl,portal));
 assert.equal(moveThroughPortal(w,pl,portal),park);
 const [exit]=park.portals;
 assert.deepEqual([pl.x,pl.y],[(PARK_ENTRY.x+.5)*32,(PARK_ENTRY.y+.5)*32]);
 assert.deepEqual([exit.x,exit.y],[PARK_EXIT.x,PARK_EXIT.y]);
 assert.equal(moveThroughPortal(w,pl,exit),w);
 assert.deepEqual([pl.x,pl.y],[(PARK_OUTSIDE_RETURN.x+.5)*32,(PARK_OUTSIDE_RETURN.y+.5)*32]);
 assert.ok(occupied(w,pl.x/32,pl.y/32));
});

test("all six stations have walkable board, exit and queue, without entering the active ride plot",()=>{
 const park=createThemePark({tileSize:32});
 assert.equal(park.themePark,true);assert.ok(!park.dungeon&&!park.mine&&!park.paidRequired);
 assert.equal(park.tiles.length,PARK_SIZE.height);assert.ok(park.tiles.every(row=>row.length===PARK_SIZE.width&&!/[WB]/.test(row)));
 const seen=walkable(park,[PARK_ENTRY.x,PARK_ENTRY.y]);
 assert.ok(seen.size>1800,seen.size);
 for(const p of PARK_RIDE_PLOTS){
  const {x,z,depth,id}=p,front=z+depth/2;
  assert.ok(!occupied(park,x,z),id+" body");
  assert.ok(occupied(park,x,front-.8),id+" board");
  assert.ok(occupied(park,x+2.4,front+1.1),id+" exit");
  for(const xx of [x-1,x,x+1,x+2])for(let qz=front+1;qz<=front+6;qz+=.5)assert.ok(occupied(park,xx,qz),id+" queue "+qz);
  const station=park.parkStations.find(s=>s.id===id);
  assert.deepEqual([station.x,station.z,station.yaw],[x,z,0]);
  assert.ok(seen.has(tileKey(Math.floor(x),Math.floor(front+3))),id+" plaza reachability");
 }
});

test("three distinct carnival booths, the ordinary bank, Law Garden and full mystery route can be reached",()=>{
 const park=createThemePark({tileSize:32}),seen=walkable(park,[PARK_ENTRY.x,PARK_ENTRY.y]);
 const from=park.objects.filter(o=>o.type==="park-game");
 assert.deepEqual(from.map(o=>o.gameId),PARK_MIDWAY_BOOTHS.map(d=>d.id));
 const hits=["keeper-iris","brass-ticket","night-ledger","sealed-letter","founders-signal","park-bank",...from.map(g=>g.id)];
 for(const id of hits){
  const o=park.objects.find(o=>o.id===id);
  assert.ok(o&&near(seen,o.x,o.y),id+" adjacent pedestrian access");
 }
 const bank=park.objects.find(o=>o.id==="park-bank");assert.equal(bank.type,"city-bank");
 assert.ok(seen.has(tileKey(LAW_GARDEN_TILE.x,LAW_GARDEN_TILE.y+1)));
 assert.ok(seen.has(tileKey(LAW_GARDEN_TILE.x,LAW_GARDEN_TILE.y)));
 assert.equal(terrainAt(park,(77+.5)*32,(69+.5)*32).solid,false);
 assert.ok(seen.has(tileKey(PARK_EXIT.x,PARK_EXIT.y)));
 assert.ok(park.parkDecor.find(o=>o.kind==="founder-dock"));
 assert.ok(!park.objects.some(o=>/fishing|pool/.test(o.type)));
});
