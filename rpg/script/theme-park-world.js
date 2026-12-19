// Starlight Boardwalk is a permanent public place, not a timed instance.
// Stable outdoor tiles and authored park tiles do not write to shared map storage.
export const THEME_PARK="starlight-boardwalk";
export const PARK_SIZE={width:88,height:80};
export const PARK_OUTDOOR_HEIGHT=78;
export const PARK_ENTRY={x:43,y:78};
export const PARK_EXIT={x:43,y:79};
export const PARK_ORIGIN=Object.freeze({x:-928,y:-592});
export const PARK_LEVEL=6;
const PARK_RAW_LEVEL=PARK_LEVEL/.44;
export const PARK_OUTSIDE_GATE={x:PARK_ORIGIN.x+43,y:PARK_ORIGIN.y+PARK_OUTDOOR_HEIGHT-2};
export const PARK_OUTSIDE_RETURN={x:PARK_OUTSIDE_GATE.x,y:PARK_OUTSIDE_GATE.y+2};
export const PARK_STATION_APPROACH={x:PARK_OUTSIDE_GATE.x,y:PARK_OUTSIDE_GATE.y+15};
export const BOARDWALK_RAIL_STATION=THEME_PARK;
export const BOARDWALK_BASIN=Object.freeze({west:PARK_ORIGIN.x-13,east:PARK_ORIGIN.x+PARK_SIZE.width+15,north:PARK_ORIGIN.y-12,south:PARK_STATION_APPROACH.y+14});
const basinEdge=(x,z)=>Math.max(BOARDWALK_BASIN.west-x,x-BOARDWALK_BASIN.east,BOARDWALK_BASIN.north-z,z-BOARDWALK_BASIN.south);
export const inBoardwalkBasin=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&basinEdge(x,z)<0;
const smooth01=x=>{const n=Math.max(0,Math.min(1,x));return n*n*(3-2*n);};
export function boardwalkRangeWeight(x,z){
 // Give the railway a long climb on both sides, without lifting the
 // station platforms into the air as the rail grades are smoothed.
 if(x<-1080||x>-570||z<-880||z>-170)return 0;
 const south=smooth01(1-Math.abs(z+280+8*Math.sin((x+885)*.035))/82)*smooth01(1-Math.abs(x+885)/160);
 const north=smooth01(1-Math.abs(z+715+10*Math.sin((x+755)*.036))/72)*smooth01(1-Math.abs(x+755)/138);
 const foothills=.23*smooth01(1-Math.abs(basinEdge(x,z)-22)/39);
 return Math.max(south,north,foothills);
}
export function boardwalkRangeElevation(x,z,raw){
 const w=boardwalkRangeWeight(x,z);if(w===0)return raw;
 const peaks=48+8*Math.sin(x*.053)+6*Math.cos(z*.063)+4*Math.cos((x+z)*.137);
 return raw+w*peaks;
}
export function boardwalkRailAccess(w,p,x,z,arrival=false){
 if(!w?.outdoorBoardwalk||!inBoardwalkBasin(x,z)||p?.devEditing===true||arrival)return true;
 return p?.boardwalkRailVisit===true;
}
// A saved visit or the genuine train landing is allowed; a teleport shortcut is not.
export function syncBoardwalkRailVisit(g){
 const p=g.player,w=g.world;
 if(!w?.outdoorBoardwalk||!p||p.mapId!=="outside")return false;
 const t=w.tileSize;
 if(!inBoardwalkBasin(p.x/t,p.y/t)){p.boardwalkRailVisit=false;return false;}
 if(p.boardwalkRailVisit||p.devEditing)return false;
 const station=w.terminalOne?.stops.get("willowfin-central"),spawn=w.spawn;
 if(!station&&!spawn)return false;
 const x=station?station.x+.5:spawn.x+.5,y=station?station.y+1.65:spawn.y+.5;
 Object.assign(p,{x:x*t,y:y*t,mapId:"outside",facing:"down",elevation:0,moving:false,jumpHeight:0,jumpActive:false,mount:null,swimY:null,recoveryRoute:null,recoveryAnchor:null,jumpSafe:null});
 g.combat?.stop?.();g.clearKeys?.();g.expedition?.update?.(g);
 g.notify?.("Starlight Boardwalk is only accessible by train. Catch one at Willowfin Central.");
 return true;
}
const TRAIL=[[PARK_OUTSIDE_GATE.x,PARK_OUTSIDE_GATE.y],[PARK_STATION_APPROACH.x,PARK_STATION_APPROACH.y],
 [PARK_STATION_APPROACH.x+8,PARK_STATION_APPROACH.y+3]];

export function outdoorParkContains(world,x,z,margin=0){
 const p=world?.outdoorBoardwalk;
 return !!p&&x>=p.x-margin&&z>=p.y-margin&&x<p.x+p.width+margin&&z<p.y+p.height+margin;
}
export function boardwalkElevation(world,x,z,raw){
 if(!world.outdoorBoardwalk)return raw;
 const dx=Math.max(PARK_ORIGIN.x-x,x-(PARK_ORIGIN.x+PARK_SIZE.width-1),0);
 const dz=Math.max(PARK_ORIGIN.y-z,z-(PARK_ORIGIN.y+PARK_SIZE.height-1),0);
 const d=Math.min(1,Math.hypot(dx,dz)/12),blend=d*d*(3-2*d);
 return PARK_RAW_LEVEL+(raw-PARK_RAW_LEVEL)*blend;
}
export function legacyBoardwalkExit(w,pos){
 if(pos?.mapId!==THEME_PARK||!w.outdoorBoardwalk)return null;
 const t=w.tileSize;
 return {mapId:"outside",x:(PARK_OUTSIDE_GATE.x+.5)*t,y:(PARK_OUTSIDE_GATE.y+.5)*t,facing:pos.facing??"up"};
}
const grass=(x,z)=>((Math.imul(x,23)^Math.imul(z,67))>>>0)%13===3?"L":"G";
const key=(x,y)=>x+","+y;
// Align the physical railings with the same tile edges that stop movement.
function pathRailings(walk,width,height){
 const rails=[];
 const run=(limit,line,axis,edge)=>{
  for(let start=0;start<limit;){
   if(!edge(start)){start++;continue;}
   let end=start+1;
   while(end<limit&&edge(end))end++;
   const mid=(start+end)/2;
   rails.push({kind:"path-rail",x:axis?line:mid,z:axis?mid:line,rotation:axis?Math.PI/2:0,length:end-start,color:0x365f60});
   start=end;
  }
 };
 // Use the outdoor footprint, so the ends of the garden and terminal walk do not get phantom rails.
 for(let z=0;z<height;z++)run(width,z,false,x=>walk(x,z-1)!==walk(x,z));
 for(let x=0;x<=width;x++)run(height,x,true,z=>walk(x-1,z)!==walk(x,z));
 return rails;
}
export function nearestBoardwalkPath(w,p,x,y,walkable){
 const t=w.tileSize,park=w.outdoorBoardwalk;
 if(!park||p?.boardwalkRailVisit!==true||!outdoorParkContains(w,x/t,y/t))return null;
 let best=null,dist=Infinity;
 const a=Math.floor(x/t),b=Math.floor(y/t);
 for(let z=b-15;z<=b+15;z++)for(let i=a-15;i<=a+15;i++){
  const k=key(i,z);
  if(!park.paths.has(k)||park.blocked.has(k))continue;
  const px=(i+.5)*t,py=(z+.5)*t,d=(px-x)**2+(py-y)**2;
  if(d<dist&&walkable(px,py)){dist=d;best={x:px,y:py,mapId:"outside"};}
 }
 return best;
}
const centers=(function(){
 const tiles=[];
 for(let i=1;i<TRAIL.length;i++){
  const [x,z]=TRAIL[i-1],[a,b]=TRAIL[i],dx=a-x,dz=b-z;
  const steps=Math.max(Math.abs(a-x),Math.abs(b-z));
  for(let j=0;j<steps;j++)tiles.push([Math.round(x+j*dx/steps),Math.round(z+j*dz/steps)]);
 }
 tiles.push(TRAIL.at(-1));
 return tiles;
})();
const trailCenters=new Set(centers.map(([x,z])=>key(x,z)));
// Foot-worn trail to the altar. It ends at the clearing, not at the old park gate.
export const AIR_ALTAR_FOOTPATH=Object.freeze([[31.5,-35.65],[28.5,-35.55],[26,-35.9],[23.8,-37.35],[21.6,-38.4],[19.6,-38.7],[17.5,-37.95],[16.5,-36.85]].map(Object.freeze));
export const PARK_RIDE_PLOTS=[
 {id:"star-coaster",name:"Starlight Comet Coaster",x:16,z:15,width:24,depth:22,theme:"astral",path:"cobble",color:0x786dda},
 {id:"moon-wheel",name:"Moonlight Observation Wheel",x:44,z:15,width:14,depth:10,theme:"moon",path:"sand",color:0xe1b858},
 {id:"lily-carousel",name:"Lily Lantern Carousel",x:72,z:15,width:13,depth:13,theme:"lily",path:"brick",color:0xe67f9f},
 {id:"willow-log-flume",name:"Willow Falls Log Flume",x:16,z:44,width:20,depth:18,theme:"willow",path:"wood",color:0x8cac5e},
 {id:"rapids-rafts",name:"Willowfin Rapids",x:44,z:44,width:20,depth:18,theme:"rapids",path:"gravel",color:0x60aeaa},
 {id:"serpent-wheel-slide",name:"Serpent Wheel Slide",x:72,z:44,width:16,depth:18,theme:"serpent",path:"brick",color:0xc36bb6}
];
export const PARK_MIDWAY_BOOTHS=[
 {id:"ring-toss",name:"Bottle Ring Toss",x:27,y:68,color:0xf0b455},
 {id:"water-race",name:"Water Jet Derby",x:34,y:68,color:0x61bfd4},
 {id:"lanterns",name:"Lantern Reflex",x:53,y:68,color:0xc484e5}
];
export const LAW_GARDEN_TILE={x:13,y:68};

function approachTiles(w){
 w.combatTerrain??=new Map();
 const clearing=[[16,-36],[16,-37],[16,-38]];
 for(let i=1;i<AIR_ALTAR_FOOTPATH.length;i++){
  const [x,z]=AIR_ALTAR_FOOTPATH[i-1],[a,b]=AIR_ALTAR_FOOTPATH[i];
  for(let t=0;t<=1;t+=.1)clearing.push([Math.floor(x+(a-x)*t),Math.floor(z+(b-z)*t)]);
 }
 for(const [x,z,local] of [...centers,...clearing.map(([a,b])=>[a,b,true])]){
  for(let dx=local?0:-1;dx<=(local?0:1);dx++)for(let dz=-1;dz<=1;dz++){
   const tx=x+dx,tz=z+dz,k=key(tx,tz),current=w.combatTerrain.get(k);
   // No buildings, doors or edited water are rewritten. Existing authored
   // assetPaths are rendered ahead of this path and retain their surface style.
   const tile=w.tiles?.[tz]?.[tx];
   if((tile&&!"GLP@".includes(tile))||(current&&!"GLP@".includes(current)))continue;
   const occupied=(w.buildings??[]).some(b=>tx>=b.x-1&&tx<b.x+(b.width??1)+1&&tz>=b.y-1&&tz<b.y+(b.height??1)+1);
   if(!occupied)w.combatTerrain.set(k,!local&&trailCenters.has(k)?"P":current??"G");
  }
 }
}
export function themeParkTrailPath(w,x,z){
 if(w.id!=="outside"||!w.outdoorBoardwalk)return null;
 if(w.streamGroundTile?.(x,z)==="W"||w.assetGround?.has(key(x,z)))return null;
 return w.outdoorBoardwalk.paths.get(key(x,z))??(!w.terminalOne&&trailCenters.has(key(x,z))?{id:"wood",rotation:0}:null);
}

export function createThemePark(w){
 const {width,height}=PARK_SIZE,rows=Array.from({length:height},(_,z)=>Array.from({length:width},(_,x)=>grass(x,z)));
 const assetPaths=new Map(),blocked=new Set(),parkDecor=[];
 const pave=(x,z,material,rotation=0)=>{if(x<=0||x>=width-1||z<=0||z>=height-1)return;rows[z][x]="P";assetPaths.set(key(x,z),{id:material,rotation});};
 const square=(x0,z0,x1,z1,material,rotation=0)=>{for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)pave(x,z,material,rotation);};
 const oval=(x0,z0,rx,rz,material)=>{for(let z=Math.floor(z0-rz);z<=Math.ceil(z0+rz);z++)for(let x=Math.floor(x0-rx);x<=Math.ceil(x0+rx);x++)if(((x+.5-x0)/rx)**2+((z+.5-z0)/rz)**2<=1)pave(x,z,material);};
 const decor=(kind,x,z,other={})=>parkDecor.push({kind,x,z,...other});
 const barrier=(x0,z0,x1,z1)=>{for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)blocked.add(key(x,z));};

 // The spine is wide enough to pass crowds. Cross paths form two loops, so
 // rides and gardens don't become bottlenecks. Brown boardwalk, brick midway,
 // and stone plaza each help identify a destination at a glance.
 square(39,8,48,76,"wood");
 square(3,28,84,34,"cobble",1);
 square(3,57,84,61,"wood",1);
 square(4,74,83,76,"wood",1);
 square(3,28,5,75,"gravel");
 square(82,28,84,76,"gravel");
 square(22,62,70,74,"brick",1);
 oval(44,71,10,7,"cobble");
 oval(65.5,68.5,7.5,5,"sand");
 // Two open garden gateways connect to a stone crosswalk around the Law altar.
 // These strips leave real planted beds between the walks, not a grass shortcut.
 square(12,66,14,75,"gravel");
 square(8,67,23,70,"gravel",1);
 square(8,68,9,75,"gravel");
 // A narrower east-side garden path connects the two main park loops.
 square(57,34,60,58,"cobble");
 square(55,46,61,49,"cobble");
 square(41,75,45,78,"wood");
 rows[PARK_EXIT.y][PARK_EXIT.x]="D";

 const parkStations=PARK_RIDE_PLOTS.map(plot=>{
  const {x,z,width,depth,path,color}=plot,halfW=width/2,halfD=depth/2,front=z+halfD;
  oval(x,z,halfW+1.5,halfD+1.8,path);
  square(Math.floor(x-halfW)-1,Math.floor(front-.8),Math.ceil(x+halfW)+1,Math.ceil(front+6),path,1);
  square(Math.floor(x)-4,Math.floor(front),Math.floor(x)+4,z<30?30:60,path);
  for(let j=Math.ceil(z-halfD);j<Math.floor(front);j++)for(let i=Math.ceil(x-halfW);i<Math.floor(x+halfW);i++){
   if(!(j>=Math.floor(front)-2&&i>=Math.floor(x)-2&&i<=Math.floor(x)+2))blocked.add(key(i,j));
  }
  const queueZ=front+5.1;
  decor("banner",x-5,queueZ,{label:plot.name,color});
  decor("lamp",x+5,queueZ,{color});
  decor("planter",x-7.4,front+4,{color});
  decor("planter",x+7.4,front+4,{color});
  return {id:plot.id,x,z,yaw:0,baseY:0,theme:plot.theme,color};
 });

 // Keep both the caretaker and her story props out of ride entrances.
 const objects=[
  {id:"keeper-iris",type:"park-npc",name:"Iris Tidemark",label:"Iris Tidemark",role:"Caretaker",x:46,y:72,skin:"#a7d9c5",gills:"#774c90",facing:"down"},
  {id:"brass-ticket",type:"park-clue",label:"Brass Admission Ticket",x:34,y:60},
  {id:"night-ledger",type:"park-clue",label:"Night Attendant's Ledger",x:66,y:62},
  {id:"sealed-letter",type:"park-clue",label:"Sealed Letter",x:77,y:69},
  {id:"founders-signal",type:"park-clue",label:"Founder’s Signal",x:81,y:72},
  {id:"park-bank",type:"city-bank",name:"Boardwalk Bank",label:"Boardwalk Bank",x:65,y:68},
  ...PARK_MIDWAY_BOOTHS.map(game=>({id:"park-game-"+game.id,type:"park-game",gameId:game.id,label:game.name,name:game.name,color:game.color,x:game.x,y:game.y})),
  ...PARK_RIDE_PLOTS.map(ride=>({id:"park-ride-"+ride.id,type:"park-ride",rideId:ride.id,label:ride.name,name:ride.name,x:ride.x-3.5,y:ride.z+ride.depth/2+4.8}))
 ];
 for(const [id,x,y,text] of [
  ["plaza",39,74,"Midway · Bank → · Law Garden ←"],
  ["water",38,57,"Water Rides · The walkways stay dry."],
  ["north",38,31,"North Promenade · Coaster · Wheel · Carousel"],
  ["founder",73,66,"Tidemark Landing · The old private dock"],
  ["garden",19,69,"Law Garden · Please stay on the path."],
  ["exit",47,76,"To Boardwalk Station · Train departures ↓"]
 ])objects.push({id:"park-sign-"+id,type:"sign",x,y,text});
 for(const z of [7,25,35,48,56,64,76])for(const x of [38.5,49.5])decor("lamp",x,z,{color:0xe8b46d});
 for(const x of [9,20,30,56,64,78])for(const z of [30,61.5])decor("planter",x,z,{color:(x+z)%2?0xd794c3:0xe9af68});
 for(const x of [6,19,24,61,71,82])decor("bench",x,74.1,{rotation:Math.PI});
 decor("garden-arch",13.5,73.6,{color:0x527a6c,width:3.5});
 decor("garden-arch",21.75,69,{color:0x527a6c,width:4.35,rotation:Math.PI/2});
 decor("garden-arch",59,36.5,{color:0x766998,width:4.4,label:"Lily Terrace"});
 decor("garden-arch",59,55.35,{color:0x766998,width:4.4,label:"Lily Terrace",rotation:Math.PI});
 decor("bench",55.85,47.4,{rotation:Math.PI/2});
 // Garden beds sit behind the path railings. Offset flower clusters avoid a grid of identical bushes.
 for(const [x,z,c] of [[10.4,66.2,0xdca8eb],[10.6,72.6,0xe7988d],[16.1,65.9,0xf1bd73],[17.9,65.6,0xab9aef],[16.9,72.4,0xdf82ac],[19.3,72.7,0xf4ca86],[20.4,65.2,0xe1addc],[56.45,41.2,0xe1addc],[61.55,42.8,0xf4ca86],[56.45,50.8,0xf1bd73],[61.55,52.0,0xdca8eb]]){
  decor("flower-bed",x,z,{color:c});
 }
 decor("banner",43.85,75.85,{color:0x527a6c,label:"Starlight Boardwalk",rotation:Math.PI,width:4.1});
 decor("founder-dock",78.5,69.5,{width:9,depth:6,color:0x957150});
 decor("founder-office",69.5,63.5,{color:0x8f7d99});
 barrier(68,63,70,65);
 decor("plaza-medallion",43.5,73.2,{color:0xeab756});

 // The dry, retired dock is still walkable. No W/B tiles or fishing objects
 // are introduced; water inside the attractions is part of their set geometry.
 square(74,67,82,74,"wood");
 const walk=(x,z)=>x>0&&x<width-1&&z>0&&z<height&&
  (z===PARK_EXIT.y?x===PARK_EXIT.x:assetPaths.has(key(x,z)))&&!blocked.has(key(x,z));
 parkDecor.push(...pathRailings(walk,width,PARK_OUTDOOR_HEIGHT));
 return {id:THEME_PARK,name:"Starlight Boardwalk",themePark:true,width,height,tileSize:w.tileSize,
  tiles:rows.map(row=>row.join("")),parkStations,parkDecor,assetPaths,
  spawn:{...PARK_ENTRY},portals:[{...PARK_EXIT,target:"outside",label:"Exit to Silverfin",themeParkGate:true}],
  accessTile:walk,
  objects,enemySpawns:[],enemies:[],buildings:[],furniture:[],treeByTile:{},rockByTile:{},trees:new Map(),rocks:new Map(),
  regions:[{id:"boardwalk-north",name:"North Promenade",startX:0,endX:width,startY:0,endY:35},{id:"boardwalk-water",name:"Water Ride Walk",startX:0,endX:width,startY:35,endY:62},
   {id:"boardwalk-garden",name:"Law Garden",startX:0,endX:22,startY:62,endY:height},{id:"boardwalk-midway",name:"Starlight Midway",startX:22,endX:72,startY:62,endY:height},{id:"boardwalk-dock",name:"Tidemark Landing",startX:72,endX:width,startY:62,endY:height}]};
}
export function addThemePark(w){
 if(w.outdoorBoardwalk)return w.outdoorBoardwalk;
 const park=createThemePark(w),{x,y}=PARK_ORIGIN,{width}=park,height=PARK_OUTDOOR_HEIGHT;
 const paths=new Map(),terrain=w.combatTerrain??=new Map(),blocked=new Set();
 const absolute=o=>({...o,x:x+o.x,y:y+o.y});
 for(let z=0;z<height;z++)for(let i=0;i<width;i++){
  const k=key(x+i,y+z),tile=park.tiles[z][i],path=park.assetPaths.get(key(i,z));
  // The local gate opens onto the station path inside the isolated basin.
  const gate=z===height-1&&Math.abs(i-PARK_EXIT.x)<=2;
  if(!park.accessTile(i,z)&&!gate)blocked.add(k);
  terrain.set(k,["D","P"].includes(tile)||gate?"P":tile);
  if(path||gate)paths.set(k,path??{id:"wood",rotation:0});
 }
 w.outdoorBoardwalk={x,y,width,height,paths,blocked,
  parkStations:park.parkStations.map(s=>({...s,x:x+s.x,z:y+s.z})),
  parkDecor:park.parkDecor.map(d=>({...d,x:x+d.x,z:y+d.z})),
  objects:park.objects.filter(o=>o.type!=="sign").map(absolute)};
 w.objects.push(...w.outdoorBoardwalk.objects);
 w.regions.unshift(...park.regions.map(r=>({...r,name:"Starlight Boardwalk · "+r.name,startX:x+r.startX,endX:x+r.endX,startY:y+r.startY,endY:y+r.endY})));
 approachTiles(w);
 return w.outdoorBoardwalk;
}
