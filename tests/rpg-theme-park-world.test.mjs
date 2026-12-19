import {parkRideDock} from "../rpg/script/theme-park-rides.js";
import {parkInteractive,updatePark} from "../rpg/script/theme-park-runtime.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {readFile} from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import {addThemePark,createThemePark,THEME_PARK,PARK_SIZE,PARK_ENTRY,PARK_EXIT,PARK_OUTSIDE_GATE,PARK_OUTSIDE_RETURN,PARK_RIDE_PLOTS,PARK_MIDWAY_BOOTHS,LAW_GARDEN_TILE,LAW_FOUNTAIN,legacyBoardwalkExit,PARK_ORIGIN,PARK_LEVEL,PARK_STATION_APPROACH,themeParkTrailPath,nearestBoardwalkPath,inBoardwalkBasin,BOARDWALK_BASIN,syncBoardwalkRailVisit} from "../rpg/script/theme-park-world.js";
import {ExpeditionWindow,areaAtGlobal,elevationAtGlobal,sampleTile,toAtlasAxis,HOME_X,HOME_Y} from "../rpg/script/expedition.js";
import {access} from "../rpg/script/world-atlas.js";
import {slopeAt,groundHeight} from "../rpg/script/landscape-3d.js";
import {canOccupy,loadWorld,terrainAt} from "../rpg/script/world.js";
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

test("the actual overworld streams a train-only mountain basin and a dry station-to-park path",async()=>{
 const fetch=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async u=>new Response(await readFile(new URL(u)));console.warn=()=>{};
 try{
  const w=await loadWorld({placements:false}),t=w.tileSize;
  const p={mapId:"outside",x:(PARK_STATION_APPROACH.x+1.5)*t,y:(PARK_STATION_APPROACH.y+.5)*t,radius:10,paidMembership:false};
  prepareWorldAssets(w);const stream=new ExpeditionWindow(w);stream.attach(p,{deferLadders:true});
  const park=w.outdoorBoardwalk;
  assert.ok(park&&addThemePark(w)===park);
  // A flat interior grading grid includes the park-side bridge landing and
  // pavilion, game and ride footprint tiles, not just the original section.
  for(let dz=.25;dz<park.height;dz+=.5)for(let dx=.25;dx<park.width;dx+=.5){
   const actual=groundHeight(w,park.x+dx,park.y+dz);
   assert.ok(Math.abs(actual-PARK_LEVEL)<1e-6,"park floor varies at "+dx+","+dz+": "+actual);
  }
  assert.equal(w.interiors[THEME_PARK],undefined);
  assert.ok(!w.portals.some(o=>o.target===THEME_PARK));
  assert.equal(occupied(w,p.x/t,p.y/t),false,"no walking into the Boardwalk station from outside");
  assert.equal(inBoardwalkBasin(p.x/t,p.y/t),true);
  for(const [x,z] of [[BOARDWALK_BASIN.west+.5,p.y/t],[BOARDWALK_BASIN.east-.5,p.y/t],[p.x/t,BOARDWALK_BASIN.north+.5],[p.x/t,BOARDWALK_BASIN.south-.5]]){
   assert.equal(canOccupy(w,x*t,z*t,p.radius,{terrainSlopes:true,allowWater:true}),false,"no bypass around the perimeter");
  }
  assert.ok(canOccupy(w,p.x,p.y,p.radius,{terrainSlopes:true,railArrival:true}),"the train may disembark here");
  const arrival={x:p.x,y:p.y};
  assert.equal(syncBoardwalkRailVisit({world:w,scene:w,player:p}),true);
  assert.equal(inBoardwalkBasin(p.x/t,p.y/t),false,"an old shortcut cannot set you down inside");
  Object.assign(p,arrival,{boardwalkRailVisit:true});
  assert.ok(occupied(w,p.x/t,p.y/t),"authorized station landing");
  assert.equal(PARK_STATION_APPROACH.x,-885);assert.equal(PARK_STATION_APPROACH.y,-501);
  for(let z=PARK_OUTSIDE_GATE.y;z<=PARK_STATION_APPROACH.y;z++){
   assert.ok(occupied(w,PARK_OUTSIDE_GATE.x+.5,z+.5));
   assert.ok(themeParkTrailPath(w,PARK_OUTSIDE_GATE.x,z));
   assert.ok(slopeAt((x,y)=>groundHeight(w,x,y),PARK_OUTSIDE_GATE.x+.5,z+.5).grade<WALK_GRADE);
  }
  assert.ok(Math.hypot(PARK_OUTSIDE_GATE.x-CITY.x,PARK_OUTSIDE_GATE.y-CITY.y)>400);
  for(const ride of PARK_RIDE_PLOTS){
   const x=PARK_ORIGIN.x+ride.x,z=PARK_ORIGIN.y+ride.z,front=z+ride.depth/2;
   assert.ok(!occupied(w,x,z),ride.id+" body");
   for(const [xx,zz] of [[x,front-.8],[x+2.4,front+1.1],[x,front+3]])assert.ok(occupied(w,xx,zz),ride.id+" access");
   const dock=parkRideDock(ride.id,park.parkStations.find(st=>st.id===ride.id));
   for(const p of [dock.entry,dock.board,dock.exit,...dock.queue])
    assert.ok(occupied(w,p.x,p.z),ride.id+" exact marked queue position "+p.x+","+p.z);
  }
  for(const o of park.objects.filter(o=>o.type==="park-game")){
   assert.ok(occupied(w,o.x+.5,o.y+.5+1.65),o.label+" has a clear walk-up");
   assert.ok(occupied(w,o.x+.5,o.y+.5+2.05),o.label+" fits portrait controls");
   assert.ok(!occupied(w,o.x+.5+1.02,o.y+.5),o.label+" cabinet has collision at the outer edge");
  }
  const iris=w.objects.find(o=>o.id==="keeper-iris");
  p.x=(iris.x+.5)*t;p.y=(iris.y+1.5)*t;
  const g={world:w,scene:w,player:p};
  assert.equal(parkInteractive(g)?.id,"keeper-iris");assert.equal(updatePark(g,100),false);
  assert.equal(park.parkStations.length,6);
  const restored=legacyBoardwalkExit(w,{mapId:THEME_PARK,x:4*t,y:8*t});
  assert.equal(restored.mapId,"outside");assert.ok(occupied(w,restored.x/t,restored.y/t));
  const law=w.portals.find(o=>o.arcaneAltar==="law");
  assert.deepEqual([law.x,law.y],[PARK_ORIGIN.x+LAW_GARDEN_TILE.x,PARK_ORIGIN.y+LAW_GARDEN_TILE.y]);
  assert.equal(w.interiors[law.target].portals[0].target,"outside");
  assert.ok(occupied(w,law.x+.5,law.y+1.5));
 }finally{globalThis.fetch=fetch;console.warn=warn;}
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
  assert.ok(o&&(o.type==="park-game"?seen.has(tileKey(o.x,o.y+2)):near(seen,o.x,o.y)),id+" adjacent pedestrian access");
 }
 const bank=park.objects.find(o=>o.id==="park-bank");assert.equal(bank.type,"city-bank");
 assert.ok(seen.has(tileKey(LAW_GARDEN_TILE.x,LAW_GARDEN_TILE.y+1)));
 assert.ok(seen.has(tileKey(LAW_GARDEN_TILE.x,LAW_GARDEN_TILE.y)));
 assert.equal(terrainAt(park,(77+.5)*32,(69+.5)*32).solid,false);
 assert.ok(seen.has(tileKey(PARK_EXIT.x,PARK_EXIT.y)));
 assert.ok(park.parkDecor.find(o=>o.kind==="founder-dock"));
 assert.ok(!park.objects.some(o=>/fishing|pool/.test(o.type)));
});

test("generated railings require footpaths and keep both Law Garden gates open",()=>{
 const w=createThemePark({tileSize:32}),seen=walkable(w,[PARK_ENTRY.x,PARK_ENTRY.y]);
 for(const [x,z] of [[43.5,77.5],[13.5,73.6],[21.75,69],[13.5,68.5],[59,36.5],[59,55.35],[43.5,31.5]]){
  assert.ok(occupied(w,x,z),"open walkway at "+x+","+z);
  assert.ok(seen.has(tileKey(Math.floor(x),Math.floor(z))));
 }
 const beds=w.parkDecor.filter(o=>o.kind==="flower-bed"||o.kind==="law-flowers");
 assert.ok(beds.length>=7);
 for(const b of beds){
  assert.equal(occupied(w,b.x,b.z),false,"flower beds cannot be traversed");
  assert.equal(canOccupy(w,b.x*32,b.z*32,10,{allowWater:true,terrainSlopes:true}),false,"jump movement may not enter landscaping");
 }
 const rails=w.parkDecor.filter(o=>["park-curb","path-rail","law-border","basin-edge"].includes(o.kind));
 assert.ok(rails.length>25);
 for(const {x,z,length,rotation} of rails){
  const axis=rotation!==0,at=axis?z:x;
  for(let p=at-length/2+.5;p<at+length/2;p++){
   const [a,b]=axis?[[x-1,Math.floor(p)],[x,Math.floor(p)]]:[[Math.floor(p),z-1],[Math.floor(p),z]];
   assert.notEqual(w.accessTile(...a),w.accessTile(...b),"rail matches a collision edge "+a+" / "+b);
  }
 }
 for(const [x,z] of [[13.5,73.6],[21.75,69],[43.5,77.5]])assert.ok(rails.every(r=>r.rotation===0?Math.abs(z-r.z)>.33||Math.abs(x-r.x)>r.length/2:Math.abs(x-r.x)>.33||Math.abs(z-r.z)>r.length/2),"gate does not have a rail across it");
});
test("a valid Boardwalk save in new landscaping moves to the nearest path in the park",()=>{
 const w={id:"outside",tileSize:32,objects:[],regions:[]};
 const park=addThemePark(w),t=w.tileSize;
 const bed=park.parkDecor.find(o=>o.kind==="flower-bed");
 const near=(x,y)=>park.paths.has(tileKey(Math.floor(x/t),Math.floor(y/t)))&&!park.blocked.has(tileKey(Math.floor(x/t),Math.floor(y/t)));
 const x=bed.x*t,y=bed.z*t,visit={boardwalkRailVisit:true};
 assert.ok(!near(x,y));
 const point=nearestBoardwalkPath(w,visit,x,y,near);
 assert.ok(point&&near(point.x,point.y));
 assert.ok(Math.hypot(point.x-x,point.y-y)<t*3);
 assert.equal(nearestBoardwalkPath(w,{boardwalkRailVisit:false},x,y,near),null);
 assert.equal(nearestBoardwalkPath(w,visit,0,0,near),null);
});

test("the fountain walk forms a full loop around a solid basin and keeps the Law Altar usable",()=>{
 const w=createThemePark({tileSize:32}),seen=walkable(w,[PARK_ENTRY.x,PARK_ENTRY.y]),f=LAW_FOUNTAIN;
 for(const [x,z] of [[5,66],[5,68],[6,64],[8,64],[10,64],[11,66],[11,69],[10,71],[8,71],[6,70],[12,69],[13,68],[13,69]]){
  assert.ok(seen.has(tileKey(x,z)),"connected path at "+x+","+z);
 }
 for(const rr of [0,.6,1.2,1.6])for(let j=0;j<16;j++){
  const a=j/16*Math.PI*2;
  assert.equal(occupied(w,f.x+Math.cos(a)*rr,f.z+Math.sin(a)*rr),false);
 }
 assert.ok(w.parkDecor.filter(d=>d.kind==="law-flowers").length>=20);
 assert.ok(w.parkDecor.filter(d=>d.kind==="law-willow").length>=3);
 assert.ok(w.parkDecor.filter(d=>d.kind==="law-lantern").length>=4);
 assert.ok(w.parkDecor.some(d=>d.kind==="basin-edge"));
 assert.ok(!w.parkDecor.some(d=>d.kind==="path-rail"&&Math.hypot(d.x-f.x,d.z-f.z)<2.85));
});

test("each midway game fronts the same uninterrupted public promenade with a level queue apron",()=>{
 const park=createThemePark({tileSize:32}),seen=walkable(park,[PARK_ENTRY.x,PARK_ENTRY.y]);
 const path=(x,z)=>park.assetPaths.get(tileKey(Math.floor(x),Math.floor(z)))?.id;
 const booths=park.objects.filter(o=>o.type==="park-game");
 assert.equal(new Set(booths.map(b=>b.y)).size,1);
 for(const b of booths){
  assert.equal(path(b.x+.5,b.y+.5),"wood");
  for(const offset of [1.65,1.85,2.05]){
   assert.ok(occupied(park,b.x+.5,b.y+.5+offset),b.name+" stand");
   assert.equal(path(b.x+.5,b.y+.5+offset),"wood");
  }
  assert.ok(seen.has(tileKey(b.x,b.y+3)),b.name+" footpath");
  assert.equal(path(b.x+.5,b.y+3.5),"brick");
 }
 for(let x=22;x<39;x++)assert.equal(path(x+.5,71.5),"brick","continuous promenade at "+x);
 for(const [x,z] of [[43,75],[43,62],[43,57],[43,34],[43,31],[32,15],[56,15],[32,39],[59,45],[78,70]])assert.ok(seen.has(tileKey(x,z)),"connected district "+x+","+z);
 const nonwalk=park.parkDecor.filter(o=>o.kind==="law-willow");
 assert.ok(nonwalk.length>=8);
 assert.equal(park.parkDecor.filter(o=>o.kind==="park-pergola").length,3);
 for(const o of park.objects.filter(o=>o.type==="park-clue"))assert.ok(path(o.x+.5,o.y+.5),o.label+" is not in a meadow");
});
