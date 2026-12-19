import {coachLayout,COACH,COACH_SIZE} from "../rpg/script/passenger-coach-layout.js";
import {createPlayer,movePlayer} from "../rpg/script/player.js";
import {EXPRESS_CLEAR_WIDTH,EXPRESS_CLEAR_HEIGHT,EXPRESS_CLEAR_LENGTH,EXPRESS_HALF_LENGTH,EXPRESS_DOOR} from "../rpg/script/starlight-train-exterior.js";
import {railBodyOverlap,railSweepImpact,tickRailImpact} from "../rpg/script/rail-impact.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {TERMINAL_ONE,TERMINAL_PREVIEW,terminalFleetSize,terminalOneDepartures,terminalOneServiceAt,validateTerminalOneSchedule,STATION_DWELL_MINUTES,TERMINAL_HEADWAY,TERMINAL_FLEET_SIZE,fleetNextArrival} from "../rpg/script/terminal-one-schedule.js";
import {installTerminalOne,terminalOnePose,terminalOneFleet,terminalExpressCarAt,WILLOWFIN_CENTRAL} from "../rpg/script/terminal-one-route.js";
import {applyRailEdit,railPath,railKey,railPorts,railEdge} from "../rpg/script/railway.js";
import {liveTrains,buildServices} from "../rpg/script/railway-service.js";
import {boardTerminal,interactRail,tickRail,nearbyStation,tryWalkOnTrain,captureRailRide,restoreRailRide,captureRailTravel,restoreRailTravel} from "../rpg/script/railway-travel.js";
import {loadWorld,canOccupy} from "../rpg/script/world.js";
import {prepareWorldAssets} from "../rpg/script/world-assets.js";
import {ExpeditionWindow} from "../rpg/script/expedition.js";
let fixture;
async function makeWorld(){
 if(fixture)return fixture;
 const fetchBefore=globalThis.fetch,warn=console.warn;
 globalThis.fetch=async url=>new Response(await readFile(new URL(url)));console.warn=()=>{};
 try{
  const world=await loadWorld({placements:false});
  const expedition=new ExpeditionWindow(world);
  prepareWorldAssets(world);expedition.attach({mapId:"outside",x:39.5*48,y:15.5*48},{deferLadders:true});
  const route=installTerminalOne(world);
  const [x,y]=[WILLOWFIN_CENTRAL.x,WILLOWFIN_CENTRAL.y];
  world.assetResources.set(x+","+y,{kind:"tree",id:"oak",rotation:0});
  expedition.relocateRailTrees();
  fixture={world,expedition,route};return fixture;
 }finally{globalThis.fetch=fetchBefore;console.warn=warn;}
}
test("the timetable repeats, boards both directions, and rejects overlaps at midnight",()=>{
 assert.deepEqual(validateTerminalOneSchedule(),[]);
 assert.deepEqual(TERMINAL_ONE.origins,[125]);
 assert.equal(TERMINAL_ONE.cycle,30);assert.equal(TERMINAL_FLEET_SIZE,3);
 assert.match(validateTerminalOneSchedule({...TERMINAL_ONE,origins:[15,1428]}).join(),/midnight/);
 assert.equal(terminalOneServiceAt(125).phase,"moving");
 assert.equal(terminalOneServiceAt(128).phase,"dwell");
 assert.equal(terminalOneServiceAt(149).direction,-1);
 assert.equal(terminalOneServiceAt(153).phase,"turnaround");
 assert.deepEqual(terminalOneDepartures("willowfin-central",1439,2).map(x=>x.minute),[1445,1455]);
 assert.deepEqual(terminalOneDepartures("willowfin-central",1439,2,TERMINAL_PREVIEW).map(x=>x.minute),[1439,1440]);
 assert.deepEqual(terminalOneDepartures("terminal-one-intermediate",125,2).map(x=>x.destination),["terminal-one-coast","willowfin-central"]);
 for(let minute=-20;minute<1460;minute+=.25)assert.ok(terminalOneServiceAt(minute),"schedule remains consistent over midnight");
});
test("one contiguous public track, paired rail joints, four accessible stops, and three distinct trains",async()=>{
 const {world,route}=await makeWorld(),{tiles,stops}=route,t=world.tileSize;
 assert.equal(stops.size,4);assert.deepEqual([...stops.values()].map(stop=>stop.stationTracks),[4,2,1,2]);assert.deepEqual(route.indexes.slice(1).map((n,i)=>Math.round((route.metric[n]-route.metric[route.indexes[i]])/24)),[25,35,23]);
 assert.deepEqual([...stops.values()].map(s=>s.stationName),["Willowfin Central","Westwood","Starlight Boardwalk","Saltglass Bay"]);
 for(const id of ["terminal-one-intermediate","terminal-one-coast"]){const s=stops.get(id);assert.equal(world.areaAt(s.x,s.y).name,s.stationName);}
 for(let i=1;i<tiles.length;i++){
  const a=tiles[i-1],b=tiles[i],dx=b.x-a.x,dy=b.y-a.y,d=dy<0?0:dx>0?1:dy>0?2:3;
  assert.equal(Math.abs(dx)+Math.abs(dy),1);assert.ok(railPorts(a).includes(d)&&railPorts(b).includes((d+2)%4));
  assert.equal(railEdge(a,d),railEdge(b,(d+2)%4));
  assert.ok(Math.abs((a.railHeight??a.height)-(b.railHeight??b.height))<.111);
  assert.equal(world.areaAt(b.x,b.y).memberOnly,false);
 }
 for(const s of stops.values())assert.ok(canOccupy(world,(s.x+(s.rotation?0:1)+.5)*t,(s.y+(s.rotation?1.48:0)+.5)*t,11,{terrainSlopes:true,railArrival:s.stationId==="starlight-boardwalk"}),s.stationName+" is walkable from its platform");
 const reserved=[...world.railway.values()].filter(x=>x.reserved);
 for(const offset of [-11,-22,-33]){
  assert.ok(reserved.some(x=>x.y===WILLOWFIN_CENTRAL.y+offset&&x.x<WILLOWFIN_CENTRAL.x-18),"its own reserved rail hall");
 }
 assert.equal(reserved.filter(r=>r.y<WILLOWFIN_CENTRAL.y&&r.x<WILLOWFIN_CENTRAL.x+9&&r.x>WILLOWFIN_CENTRAL.x-34).length,83);
 assert.equal(applyRailEdit(world,{action:"remove",id:"rail-straight",source:railKey(WILLOWFIN_CENTRAL.x,WILLOWFIN_CENTRAL.y),...WILLOWFIN_CENTRAL,uid:"ignored"}),false);
 assert.ok(railPath(world,stops.get("willowfin-central"),stops.get("starlight-boardwalk")));
 for(const min of [4,5,22,31,58,80,119,1440]){
  world.terminalOneClock=min;
  const trains=liveTrains(world,0);
  assert.equal(trains.filter(x=>x.terminal).length,3);
  assert.ok(Number.isFinite(trains[0].x)&&Number.isFinite(trains[0].z));
 }
 assert.equal(world.portals.some(p=>p.target==="starlight-boardwalk"),false);
 const a=terminalOnePose(world,75.5),b=terminalOnePose(world,80);
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>30);
});
test("rail clock drives first-person boarding and arrival, with a real overworld disembark",async()=>{
 const {world,expedition,route}=await makeWorld(),from=route.stops.get("willowfin-central"),to=route.stops.get("starlight-boardwalk");
 const t=world.tileSize,player={x:(from.x+.5)*t,y:(from.y+1.5)*t,mapId:"outside",radius:11};
 const g={world,expedition,player,terminalOneTicket:{from:from.stationId,route:"route-1"},clock:{minutes:153,fraction:0},active:true,renderer:{mode:"third",setMode(m){this.mode=m;}},
  terminalClockSource(){return this.clock.minutes+this.clock.fraction;},get scene(){return world.interiors[player.mapId]??world;},notify(){},location:{},combat:{hostile:()=>false,stop(){}},workQueue:{cancel(){}},clearKeys(){}};
 assert.ok(boardTerminal(g,from,to,()=>{}));assert.equal(g.renderer.mode,"first");assert.equal(g.renderer.railCameraLock,true);
 assert.equal(g.railRide.origin.mapId,"outside");assert.equal(g.scene.terminalCar,true);
 const start=g.scene.railPosition;g.clock.minutes=156;tickRail(g,0);assert.notEqual(g.scene.railPosition.x,start.x);
 g.clock.minutes=164;tickRail(g,0);assert.equal(g.railRide.arrived,true);
 assert.equal(interactRail(g),true);assert.equal(g.scene,world);
 assert.equal(player.boardwalkRailVisit,true);
 assert.ok(Math.hypot(player.x/t-(to.x+.5),player.y/t-(to.y+.5))<=2);
 assert.equal(g.renderer.railCameraLock,false);assert.equal(g.renderer.mode,"third");
 assert.equal(world.terminalOneClock,164);
});
test("conflicting custom services do not run two consists on the same line",()=>{
 const w={railway:new Map()};
 for(let i=0;i<=3;i++)w.railway.set("0,"+i,{id:i===0||i===3?"rail-station":"rail-straight",x:0,y:i,height:2,grade:0,rotation:0,stationName:"Test "+i,stationId:"s"+i,trainCount:5,route:i===0?"s3":i===3?"s0":""});
 assert.equal(buildServices(w).length,1);
});

test("Saltglass Bay is an ocean-connected inlet with dry headlands and a dry station",async()=>{
 const {world,route}=await makeWorld(),s=route.stops.get("terminal-one-coast");
 for(let x=-801;x<=-768;x++){
  assert.equal(world.streamGroundTile(x,s.y),"W", "connected inlet at "+x);
  const water=world.waterModel.sample(x+.5,s.y+.5);
  assert.ok(water?.edge>=0&&water.ocean,"ocean at "+x);
 }
 for(const y of [s.y-27,s.y+27])assert.notEqual(world.streamGroundTile(-779,y),"W");
 for(const x of [s.x-1,s.x,s.x+1])assert.notEqual(world.streamGroundTile(x,s.y),"W");
});

test("rails and coaches follow one gradual alignment clear of outdoor buildings",async()=>{
 const {world,route}=await makeWorld(),turns=[];
 for(let i=1;i<route.line.length-1;i++){
  const a=route.line[i-1],p=route.line[i],b=route.line[i+1];
  const bend=Math.abs(Math.atan2((p.x-a.x)*(b.z-p.z)-(p.z-a.z)*(b.x-p.x),(p.x-a.x)*(b.x-p.x)+(p.z-a.z)*(b.z-p.z)));
  if(bend>.001)turns.push(bend);
  assert.ok(!world.buildings.some(o=>p.x>o.x-.85&&p.x<o.x+(o.width??1)+.85&&p.z>o.y-.85&&p.z<o.y+(o.height??1)+.85),p.x.toFixed(2)+","+p.z.toFixed(2)+" clears authored buildings");
  assert.deepEqual(route.tiles[i].alignment[4],route.tiles[i+1].alignment[0]);
 }
 assert.ok(turns.length>30&&Math.max(...turns)<Math.PI/12,"no sharp turns");
 const s=route.stops.get("willowfin-central"),t=world.tileSize;
 assert.deepEqual([s.x,s.y],[7,-46]);
 assert.equal(world.areaAt(s.x,s.y).name,"Forest 48,46");
 assert.ok(canOccupy(world,14.03*t,-42.68*t,11),"trackside doorway stays open");
 assert.ok(canOccupy(world,13.5*t,-34.38*t,11),"new public entrance remains open");
 assert.equal(canOccupy(world,13.5*t,-32.3*t,11),false,"masonry beside public entrance");
 assert.ok(canOccupy(world,7.5*t,-40.5*t,11),"walkable enclosed hall");
 assert.equal(nearbyStation({world,scene:world,player:{x:7.5*t,y:-40.5*t}}),s,"departures can open from the hall");
});

test("Willowfin trains take the bypass and loop before arriving westbound",async()=>{
 const {world,route}=await makeWorld(),pose=t=>terminalOnePose(world,t),stop=route.stops.get("willowfin-central");
 assert.equal(pose(152.999).waiting,false);
 for(const t of [153,154,154.999]){assert.equal(pose(t).waiting,true);assert.equal(pose(t).schedule.direction,1);assert.ok(pose(t).dx<0,"westbound at platform");}
 assert.ok(pose(155.1).x<stop.x+.5,"departs west without reversing");
 const visited=Array.from({length:401},(_,i)=>pose(149+i/100));
 const eastLoop=visited.findIndex(p=>p.x>stop.x+20);
 assert.ok(eastLoop>0,"train goes east around the station before boarding");
 const bypass=visited.find(p=>Math.abs(p.x-stop.x-.5)<1&&p.z<stop.y-3);
 assert.ok(bypass&&bypass.dx>0&&!bypass.waiting);
 assert.ok(route.turnback.loop.line.every(p=>world.streamGroundTile(Math.floor(p.x),Math.floor(p.z))!=="W"&&!world.buildings.some(b=>p.x>b.x-.85&&p.x<b.x+(b.width??1)+.85&&p.z>b.y-.85&&p.z<b.y+(b.height??1)+.85)));
 for(const t of [148.999,152.999,154.999,178.999,182.999,184.999]){
  const a=pose(t),b=pose(t+.002);
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.08,"position continuous at "+t);
  assert.ok((a.dx*b.dx+a.dz*b.dz)*a.physicalFacing*b.physicalFacing>0,"cab continuity at "+t);
 }
 const {railTunnelCuts}=await import("../rpg/script/railway.js");
 assert.deepEqual(railTunnelCuts(world,stop.x+6,stop.y-7,stop.x+24,stop.y+5,()=>stop.height+1),[],"surface rails cannot punch terrain holes by the portal");
});
test("one-minute rail test mode never changes the public clock",async()=>{
 const {railPreviewEnabled}=await import("../rpg/script/terminal-rail-preview.js");
 assert.equal(railPreviewEnabled({hostname:"localhost",search:"?railtest=1"}),true);
 assert.equal(railPreviewEnabled({hostname:"feat-test.project.pages.dev",search:"?railtest=1"}),true);
 assert.equal(railPreviewEnabled({hostname:"princesstg-creations.com",search:"?railtest=1"}),false);
 assert.equal(railPreviewEnabled({hostname:"localhost",search:""}),true);
 assert.equal(railPreviewEnabled({hostname:"feat-test.project.pages.dev",search:""}),true);
 assert.equal(railPreviewEnabled({hostname:"localhost",search:"?railtest=0"}),false);
 assert.equal(railPreviewEnabled({hostname:"princesstgcreations.pages.dev",search:"?railtest=1"}),false);
 assert.equal(TERMINAL_PREVIEW.headway,1);assert.equal(TERMINAL_PREVIEW.dwell*60,30);assert.equal(terminalFleetSize(TERMINAL_PREVIEW),22);
 assert.deepEqual(validateTerminalOneSchedule(TERMINAL_PREVIEW),[]);
 for(const [i,[a,b,f,d]] of TERMINAL_ONE.slots.entries())if(f!==d)assert.ok(Math.abs((b-a)-(TERMINAL_PREVIEW.slots[i][1]-TERMINAL_PREVIEW.slots[i][0]))<1e-8,"same travel speed on every leg");
});

test("three moving trains stay apart over a full circuit, with exact stop intervals",async()=>{
 const {world,route}=await makeWorld();
 let closest=Infinity,worst;
 for(let t=125;t<125+TERMINAL_ONE.cycle;t+=1/120){
  const fleet=terminalOneFleet(world,t);
  assert.equal(new Set(fleet.map(p=>p.id)).size,TERMINAL_FLEET_SIZE);
  for(let i=0;i<fleet.length;i++)for(let j=i+1;j<fleet.length;j++){
   const u=fleet[i],v=fleet[j];
   if(Math.hypot(u.x-v.x,u.z-v.z)>EXPRESS_HALF_LENGTH*2+1)continue;
   for(let c=0;c<3;c++)for(let d=0;d<3;d++){
    const a=terminalExpressCarAt(u,c),b=terminalExpressCarAt(v,d),distance=Math.hypot(a.x-b.x,a.z-b.z);
    if(Math.abs(a.y-b.y)>EXPRESS_CLEAR_HEIGHT||distance>EXPRESS_CLEAR_LENGTH+.8)continue;
    const sep=(p,q)=>{
     const len=Math.hypot(p.dx,p.dz),ux=p.dx/len,uz=p.dz/len,dx=q.x-p.x,dz=q.z-p.z;
     return Math.max(Math.abs(dx*ux+dz*uz)/EXPRESS_CLEAR_LENGTH,Math.abs(dx*uz-dz*ux)/EXPRESS_CLEAR_WIDTH);
    };
    const clearance=Math.max(sep(a,b),sep(b,a));
    if(clearance<closest){closest=clearance;worst={t,i,j,a:u.schedule,b:v.schedule,distance,c,d};}
   }
  }
 }
 assert.ok(closest>=1,"coaches overlap: "+JSON.stringify(worst));
 for(const [i,station] of TERMINAL_ONE.stationIds.entries()){
  const platform=i===1?2:1;
  for(const track of [1,platform]){
   const rows=terminalOneDepartures(station,125,5,TERMINAL_ONE,track);
   assert.equal(rows.length,5);
   for(const direction of [-1,1]){const same=rows.filter(r=>r.direction===direction);assert.ok(same.slice(1).every((r,j)=>r.minute-same[j].minute===TERMINAL_HEADWAY));}
  }
  assert.ok(fleetNextArrival(station,1439)>1439&&fleetNextArrival(station,1439)<=1449);
 }
 for(const [a,b,f,to] of TERMINAL_ONE.slots)if(f===to){
  const at=125+a;
  assert.equal(terminalOnePose(world,at).waiting,true);
  assert.equal(terminalOnePose(world,at+(b-a)-.001).waiting,true);
  assert.equal(terminalOnePose(world,at+(b-a)).waiting,false);
 }
 assert.ok(route.returnLine.length===route.line.length);
});

test("all four kiosk access points are walkable and select the matching station",async()=>{
 const {world,route}=await makeWorld(),t=world.tileSize;
 const {terminalServiceNear}=await import("../rpg/script/terminal-one-services.js");
 for(const stop of route.stops.values()){
  const [u,v]=stop.stationId==="willowfin-central"?[12.73,-3.75]:[6.54+(stop.stationId==="starlight-boardwalk"?2:0),2.12];
  const x=(stop.x+.5+(stop.rotation===1?-v:u))*t,y=(stop.y+.5+(stop.rotation===1?u:v))*t;
  const g={world,scene:world,player:{x,y}};
  assert.equal(nearbyStation(g),stop);
  assert.ok(canOccupy(world,x,y,11,{terrainSlopes:true,railArrival:stop.stationId==="starlight-boardwalk"}),stop.stationName+" kiosk is reachable");
  assert.equal(terminalServiceNear(g,stop)?.id,"dispatch");
  if(stop.stationId==="willowfin-central")for(let f=0;f<=1;f+=.05){const u=11.12+(12.73-11.12)*f,v=-7+(-3.75+7)*f;assert.ok(canOccupy(world,(stop.x+.5-v)*t,(stop.y+.5+u)*t,11,{terrainSlopes:true}),"clear line from main entrance to kiosk");}
 }
});

test("physical contact from a moving train uses normal defeat; stopped trains, riders, and bystanders are safe",async()=>{
 const {world}=await makeWorld(),t=world.tileSize,depart=TERMINAL_ONE.origins[0]+TERMINAL_ONE.cycle,q=terminalOnePose(world,depart+.09);
 const make=(offset=0,scene=world,ride=false)=>({world,scene,railRide:ride?{}:null,player:{x:q.x*t,y:(q.z+offset)*t,mapId:"outside",radius:11,stats:{health:100}},paused:()=>false,notify(){},defeated(){this.hit=true;}});
 const frame=(g,time,minute)=>{world.terminalOneClock=minute;return tickRailImpact(g,time);};
 const direct=make();
 assert.equal(frame(direct,1000,depart+.04),false);
 assert.equal(frame(direct,1050,depart+.09),true);
 assert.equal(direct.player.stats.health,0);
 assert.equal(direct.hit,true);
 for(const safe of [make(1.52),make(0,{id:"terminal-concourse"}),make(0,world,true),{...make(),paused:()=>true}]){
  assert.equal(frame(safe,1000,depart+.04),false);assert.equal(frame(safe,1050,depart+.09),false);assert.equal(safe.player.stats.health,100);
 }
 const stopped=make();frame(stopped,1000,depart-1.10);assert.equal(frame(stopped,1050,depart-1.05),false);
 const stale=make();frame(stale,1000,depart-.50);assert.equal(frame(stale,1050,depart+.09),false);
 const body={x:0,z:0,y:0,radius:11/48},cab={terminal:true,dx:1,dz:0,physicalFacing:1,x:0,y:0,z:0,waiting:false};
 assert.equal(railBodyOverlap(body,{...cab,waiting:true}),false);
 assert.equal(railBodyOverlap({...body,y:-3.82},cab),false,"the same XY beneath the tracks is safe");
 assert.equal(railBodyOverlap({...body,y:1.25},cab),false);
 assert.equal(railSweepImpact(body,body,u=>({...cab,x:-3+u*6}),.2),true);
 assert.equal(railSweepImpact(body,body,u=>({...cab,x:-3+u*6}),4),false);
});

test("return boarding follows the selected consist and reports the matching platform",async()=>{
 const {world,expedition,route}=await makeWorld(),from=route.stops.get("terminal-one-intermediate"),to=route.stops.get("willowfin-central");
 const t=world.tileSize,player={x:(from.x+.5)*t,y:(from.y+1.5)*t,mapId:"outside",radius:11};
 const g={world,expedition,player,active:true,terminalOneTicket:{from:from.stationId,route:"route-1"},now:148,terminalClockSource(){return this.now;},get scene(){return world.interiors[player.mapId]??world;},
  notify(){},location:{},combat:{hostile:()=>false,stop(){}},workQueue:{cancel(){}},clearKeys(){}};
 const train=terminalOneFleet(world,g.now).find(p=>p.station===from&&p.schedule.direction===-1);
 assert.equal(train.schedule.track,2);
 assert.ok(boardTerminal(g,from,to,()=>{},train.fleetIndex));
 g.now=149.5;tickRail(g);assert.equal(g.scene.railPosition.id,train.id);assert.equal(g.scene.railPosition.waiting,false);
 g.now=153.25;tickRail(g);assert.equal(g.scene.railPosition.id,train.id);assert.equal(g.railRide.arrived,true);
 assert.equal(interactRail(g),true);
});

test("both train tracks cross high ground above the Boardwalk approach without burying the rails",async()=>{
 const {world,route}=await makeWorld();
 const {BOARDWALK_BASIN,boardwalkRangeWeight}=await import("../rpg/script/theme-park-world.js");
 const {groundHeight}=await import("../rpg/script/landscape-3d.js");
 const station=route.stops.get("starlight-boardwalk");
 for(const line of [route.line,route.returnLine]){
  const section=line.filter(p=>p.z>BOARDWALK_BASIN.south+135&&p.z<BOARDWALK_BASIN.south+275&&Math.abs(p.x-station.x)<10);
  assert.ok(section.length>50);
  const crest=section.filter(p=>boardwalkRangeWeight(p.x,p.z)>.85);
  assert.ok(crest.length>10);
  assert.ok(Math.max(...crest.map(p=>p.y))>=station.height+12,"train crosses a real high ridge");
  for(const p of crest)assert.ok(p.y+0.02>=groundHeight(world,p.x,p.z),"railhead stays above mountain surface");
 }
});

test("each exterior coach follows its own rail chord and uses the same collision hull",async()=>{
 const {world}=await makeWorld();
 for(let t=125;t<155;t+=.1){
  const a=terminalOnePose(world,t);
  const q=[0,1,2].map(i=>terminalExpressCarAt(a,i));
  assert.ok(q.every(p=>[p.x,p.y,p.z,p.dx,p.dy,p.dz].every(Number.isFinite)));
  for(let i=1;i<3;i++)assert.ok(Math.hypot(q[i].x-q[i-1].x,q[i].z-q[i-1].z)>2.25);
  if(a.waiting)continue;
  const nose=q[0];assert.equal(railBodyOverlap({x:nose.x,y:nose.y+.32,z:nose.z,radius:.22},a),true);
  assert.equal(railBodyOverlap({x:nose.x,y:nose.y-4,z:nose.z,radius:.22},a),false);
 }
});

test("rendered railheads and roadbed meet exactly across sloping streamed tiles",async()=>{
 const {world,route}=await makeWorld();
 const {trackRibbonSections,drawRail}=await import("../rpg/script/railway-models.js");
 const {groundHeight}=await import("../rpg/script/landscape-3d.js");
 const ground=(x,z)=>groundHeight(world,x,z);
 let connected=0,graded=false;
 const compare=(a,b)=>a.forEach((v,i)=>assert.ok(v.every((n,j)=>Math.abs(n-b[i][j])<1e-9)));
 for(let i=1;i<route.tiles.length;i++){
  const a=route.tiles[i-1].alignment,b=route.tiles[i].alignment;
  const left=trackRibbonSections(a,ground).at(-1),right=trackRibbonSections(b,ground)[0];
  compare(left.bed,right.bed);for(let side=0;side<2;side++)compare(left.rails[side],right.rails[side]);
  connected++;
  if(Math.abs(left.pitch)>.03&&!graded){
   graded=true;
   const boxes=[],faces=[];
   drawRail((...p)=>boxes.push(p),{...route.tiles[i],id:"rail-straight"},ground,()=>{},(...p)=>faces.push(p));
   assert.ok(faces.length>=36);
   assert.ok(faces.some(([,a,,b])=>Math.abs(a[1]-b[1])>.001),"continuous sloped faces");
   assert.ok(boxes.some(row=>row[0]==="rail-detail-box"&&row[1]===0x614b39&&Math.abs(row[10])>.03),"ties follow grade");
  }
 }
 assert.ok(connected>1000&&graded);
 const segments=[...world.railway.values()].flatMap(a=>a.turnoutPieces??[]);
 assert.ok(segments.some(slice=>slice.length===5&&slice.every(p=>Number.isFinite(p.tangentY))));
});

test("every Route 1 platform has level rails and both end stations keep their forks outside",async()=>{
 const {world,route}=await makeWorld(),{groundHeight}=await import("../rpg/script/landscape-3d.js");
 for(const [k,n] of route.indexes.entries()){
  const station=[...route.stops.values()][k],left=k===0?-9:-7,right=k===0?28:7;
  assert.ok(station.height-station.railHeight>.3,"tracks, not platform, are lowered");
  assert.ok(Math.abs(station.railHeight+EXPRESS_DOOR.sill-(station.height+.02))<1e-8,"outbound sill and platform surface line up");
  assert.ok(Math.abs(station.returnHeight+EXPRESS_DOOR.sill-(station.height+.02))<1e-8,"return sill and platform surface line up");
  for(let j=n+left;j<=n+right;j++){
   const a=route.line[j],b=route.returnLine[j];
   assert.ok(Math.abs(a.y-station.railHeight)<1e-8,station.stationName+" outbound platform is level");
   assert.ok(Math.abs(b.y-station.returnHeight)<1e-8,station.stationName+" return platform is level");
   for(const p of [a,b])assert.ok(groundHeight(world,p.x,p.z)<p.y+.02,station.stationName+" railhead sits clear of terrain");
   assert.ok(k===2||k===3?Math.hypot(a.x-b.x,a.z-b.z)<1e-9:Math.hypot(a.x-b.x,a.z-b.z)>(k===0?4.8:3.4),station.stationName+" platform uses the correct physical rails");
   assert.ok(station.rotation===1?Math.abs(a.z-station.y-.5)<1e-9:Math.abs(a.x-station.x-.5)<1e-9,station.stationName+" platform track is straight");
  }
 }
 const first=route.returnLine.findIndex(p=>!p.shared),last=route.returnLine.findLastIndex(p=>!p.shared);
 const switchPieces=[...world.railway.values()].flatMap(a=>a.turnoutPieces??[]).filter(a=>a[0].chain>=first-1&&a.at(-1).chain<=last+1&&a[0].x===route.returnLine[a[0].chain]?.x&&a[0].z===route.returnLine[a[0].chain]?.z&&a.at(-1).x===route.returnLine[a.at(-1).chain]?.x&&a.at(-1).z===route.returnLine[a.at(-1).chain]?.z).sort((a,b)=>a[0].chain-b[0].chain);
 assert.equal(switchPieces[0][0].chain,Math.max(0,first-1));
 assert.equal(switchPieces.at(-1).at(-1).chain,last+1);
 for(let i=1;i<switchPieces.length;i++){
  const a=switchPieces[i-1].at(-1),b=switchPieces[i][0];
  if(a.chain!==b.chain)assert.ok(route.returnLine.slice(a.chain,b.chain+1).every(p=>p.shared),"only the shared Boardwalk track omits a second ribbon");
  else assert.deepEqual(a,b,"return ribbon has no apparent seams");
 }
});

test("That Was Pointless only unlocks for a continuous full circuit on the same train",async()=>{
 const {world,route}=await makeWorld(),from=route.stops.get("willowfin-central"),to=route.stops.get("starlight-boardwalk"),t=world.tileSize;
 const make=now=>{
  const g={world,now,saved:0,player:{mapId:"outside",x:(from.x+.5)*t,y:(from.y+1.5)*t,radius:11},
   terminalOneTicket:{route:"route-1",from:from.stationId},terminalClockSource(){return this.now;},get scene(){return world.interiors[this.player.mapId]??world;},
   notify(){},location:{},combat:{hostile:()=>false,stop(){}},workQueue:{cancel(){}},clearKeys(){},saves:{save(){g.saved++;}}};
  assert.ok(boardTerminal(g,from,to,()=>{}));return g;
 };
 const step=(g,minute)=>{g.now=minute;tickRail(g);};
 const unlocked=g=>g.featureState?.achievements?.unlocked.includes("that_was_pointless")??false;
 const quit=make(153);step(quit,153);quit.player.mapId="outside";step(quit,154);step(quit,183);assert.equal(unlocked(quit),false);
 const jumped=make(153);step(jumped,182);assert.equal(unlocked(jumped),false);
 const g=make(1433),train=g.railRide.fleetIndex,end=g.railRide.circuitAt;
 for(let n=g.now;n<end;n+=.25){step(g,n);assert.equal(unlocked(g),false);}
 step(g,end);assert.equal(g.railRide.fleetIndex,train);assert.ok(unlocked(g),"an actual returning trip may cross midnight");
 assert.equal(g.saved,3,"saved when boarding, departing, and when awarded");
 for(let n=end+.5;n<=end+30;n+=.5)step(g,n);
 assert.equal(g.featureState.achievements.counts.routeOneCircuits,1);
 assert.equal(g.saved,3);
});

test("placed chairs and carriage seats have real sitting positions and release movement safely",async()=>{
 const {world}=await makeWorld(),{nearestSeat,sitOnChair,standFromChair,syncChairSeat}=await import("../rpg/script/chair-seating.js");
 const t=world.tileSize,chair={x:3,y:3,w:1,h:1,furniture:{kind:"f0",rotation:1}},
 room={id:"chair-test",width:8,height:8,tileSize:t,tiles:Array.from({length:8},()=> "........"),objects:[],furniture:[],estateObjects:[chair]};
 const g={scene:room,player:{x:4.55*t,y:3.50*t,mapId:room.id,radius:11,facing:"left"},combat:{hostile:()=>false}};
 const start=g.player.x;
 assert.equal(nearestSeat(g)?.facing,"left");
 assert.ok(sitOnChair(g));assert.ok(g.player.chairSeat);
 assert.equal(g.player.chairSeat.origin.x,start);
 assert.notEqual(g.player.x,start);
 assert.ok(standFromChair(g));assert.equal(g.player.x,start);assert.equal(g.player.chairSeat,null);
 assert.ok(sitOnChair(g));room.estateObjects=[];syncChairSeat(g);assert.equal(g.player.chairSeat,null);
 room.estateObjects=[chair];g.player.x=6*t;assert.equal(sitOnChair(g),false);
 const train={...room,id:"rail-passenger",railCar:true,terminalCar:true,width:6,height:23,tiles:Array.from({length:23},()=> "......"),estateObjects:[]};
 Object.assign(g,{scene:train,railRide:{seated:false}});
 Object.assign(g.player,{mapId:train.id,x:2.65*t,y:4.46*t});
 assert.ok(sitOnChair(g));assert.equal(g.player.facing,"up");assert.equal(g.player.railSeated,true);assert.equal(g.railRide.seated,true);
 assert.ok(standFromChair(g));assert.equal(g.player.x,2.65*t);assert.equal(g.player.railSeated,false);
 g.player.x=3*t;g.player.y=5.92*t;assert.equal(sitOnChair(g),false,"standing in the aisle while distant does not snap to a seat");
});

test("walk-on warns without a ticket and leaves riders on all six boarding platforms at departure",async()=>{
 const {world,expedition,route}=await makeWorld(),{terminalWalkDoors}=await import("../rpg/script/terminal-boarding.js");
 const t=world.tileSize,seen=new Set();
 for(let now=125.25;now<155;now+=.5){
  for(const train of terminalOneFleet(world,now)){
   if(!train.waiting||!train.station)continue;
   const id=train.station.stationId,key=id+":"+train.schedule.track+":"+train.schedule.direction;
   if(seen.has(key))continue;
   const d=terminalWalkDoors(world,train.x,train.z,now).find(a=>a.train.id===train.id&&a.car===1);
   if(!d)continue;
   const {walkHeight}=await import("../rpg/script/landscape-3d.js"),threshold=d.ground(1.13);
   assert.ok(Math.abs(walkHeight(world,threshold.x,threshold.z)-d.y-EXPRESS_DOOR.sill)<1e-6,key+" walks straight across the level threshold");
   seen.add(key);
   const old=d.ground(1.12),step=d.ground(.66),messages=[];
   const player={x:step.x*t,y:step.z*t,mapId:"outside",radius:11,facing:"down",stats:{health:15}};
   const g={world,player,expedition,now,terminalClockSource(){return this.now;},get scene(){return world.interiors[player.mapId]??world;},notify:m=>messages.push(m),location:{},combat:{hostile:()=>false,stop(){}},workQueue:{cancel(){}},clearKeys(){}};
   assert.equal(tryWalkOnTrain(g,step.x*t,step.z*t),false);
   assert.equal(tryWalkOnTrain(g,old.x*t+d.fx*t,old.z*t+d.fz*t),false,"not through the body of the carriage");
   Object.assign(player,{x:step.x*t,y:step.z*t});
   assert.ok(tryWalkOnTrain(g,old.x*t,old.z*t),key);
   assert.equal(player.mapId,"rail-passenger");assert.equal(player.stats.health,15);
   assert.match(messages.at(-1),/need a Route 1 ticket/);
   const preview=g.railRide;assert.equal(g.scene.width,8);assert.equal(preview.carIndex,d.car);
   assert.ok(Math.abs(player.x/t-g.scene.width/2)>1.5,"walk-on places the rider just inside the side door, not in the middle of the aisle");
   assert.equal(captureRailRide(g),null,"offline saves cannot turn a preview into a free ride");
   if(seen.size===1){
    assert.ok(interactRail(g));assert.equal(player.mapId,"outside","leave voluntarily from the door before departure");
    Object.assign(player,{x:step.x*t,y:step.z*t});assert.ok(tryWalkOnTrain(g,old.x*t,old.z*t));
   }
   g.now=preview.ticketCheckAt-.001;tickRail(g);assert.ok(g.railRide,"allowed to stay up to departure");
   player.chairSeat={origin:{x:player.x,y:player.y}};player.railSeated=true;
   g.now=preview.ticketCheckAt;tickRail(g);
   assert.equal(g.railRide,null);assert.equal(player.mapId,"outside");assert.equal(player.stats.health,15);
   assert.equal(player.x,preview.origin.x);assert.equal(player.y,preview.origin.y);
   assert.equal(player.chairSeat,null);assert.equal(player.railSeated,false);assert.match(messages.at(-1),/left on the platform/);
   g.now=now;
   g.terminalOneTicket={route:"route-1",from:id};
   Object.assign(player,{x:step.x*t,y:step.z*t});
   assert.ok(tryWalkOnTrain(g,old.x*t,old.z*t));assert.ok(g.railRide.walkOn);
   assert.equal(g.railRide.fleetIndex,train.fleetIndex);
   assert.equal(g.terminalOneTicket.from,id);assert.equal(g.scene.terminalCar,true);
   assert.ok(captureRailRide(g),"ticketed rider can log out and resume aboard");
   tickRail(g);assert.notEqual(g.railRide.arrived,true,"no immediate exit at the boarding station");
   const nextId=TERMINAL_ONE.stationIds[TERMINAL_ONE.stationIds.indexOf(id)+train.schedule.direction];
   for(let at=now+.25;at<now+12&&!g.railRide.arrived;at+=.25){g.now=at;tickRail(g);}
   assert.equal(g.terminalOneTicket,null,"the ticket is collected when the train leaves");
   assert.equal(g.railRide.arrived,true,"any next platform permits alighting");
   assert.equal(tickRailImpact(g,1050),false,"a rider cannot be hit by their own train at departure");assert.equal(player.stats.health,15);
   assert.equal(g.railRide.to.stationId,nextId);
   assert.ok(interactRail(g));assert.equal(player.mapId,"outside");
  }
 }
 assert.equal(seen.size,6,"both directions at intermediate stations and both termini");
});

 test("the boarding spawn looks down the aisle and real movement stops at chair edges",async()=>{
  const {world,route}=await makeWorld(),t=world.tileSize,from=route.stops.get("willowfin-central"),to=route.stops.get("starlight-boardwalk");
  const p=createPlayer(world);Object.assign(p,{x:(from.x+.5)*t,y:(from.y+1.5)*t,mapId:"outside"});
  const g={world,player:p,terminalOneTicket:{from:from.stationId,route:"route-1"},terminalClockSource:()=>153,
   get scene(){return world.interiors[p.mapId]??world;},renderer:{firstPersonActive:true,setMode(){}},workQueue:{cancel(){}},combat:{hostile:()=>false,stop(){}},clearKeys(){},location:{},notify(){}};
  assert.ok(boardTerminal(g,from,to,()=>{}));
  const hall=g.scene,{seats,left,right}=coachLayout(hall.width,hall.height);
  assert.equal(p.x/t,hall.width/2);assert.equal(g.renderer.yaw,Math.PI);assert.equal(p.facing,"down");
  assert.ok(canOccupy(hall,p.x,p.y,p.radius));
  for(let n=0;n<145;n++)movePlayer(p,hall,new Set(["s"]),.035);
  assert.ok(p.y/t>20&&p.y/t<hall.height-1,"walked the length of the center aisle");
  for(const seat of seats){
   assert.equal(canOccupy(hall,seat.x*t,seat.z*t,p.radius),false);
   assert.ok(canOccupy(hall,3*t,seat.z*t,p.radius));
  }
  const row=seats.find(q=>q.z>7&&q.x<3);
  p.x=3*t;p.y=row.z*t;
  for(let n=0;n<24;n++)movePlayer(p,hall,new Set(["a"]),.020);
  assert.ok(p.x/t>=row.maxX+p.radius/t&&p.x/t<row.maxX+p.radius/t+.08,"avatar stops at the rendered chair");
  for(let n=0;n<24;n++)movePlayer(p,hall,new Set(["d"]),.020);
  assert.ok(p.x/t<=seats.find(q=>q.z===row.z&&q.x>3).minX-p.radius/t&&p.x/t>left);
  assert.ok(p.x/t<right);
  // Stand and seated eye lines both clear the shortened headrest.
  assert.ok(COACH.seatBackTop<1.05-.17);
 });

 test("Willowfin Central can be entered and left on foot at zero stamina",async()=>{
  const {world,route}=await makeWorld(),s=route.stops.get("willowfin-central"),t=world.tileSize;
  const p=createPlayer(world),old=world.assetPlayer;
  Object.assign(p,{x:(s.x+.5+14.25)*t,y:(s.y+.5+11.12)*t,mapId:"outside"});p.stats.stamina=0;world.assetPlayer=p;
  try{
   for(let n=0;n<155&&s.x+.5-p.x/t<-5.05;n++)movePlayer(p,world,new Set(["a"]),.025);
   assert.ok(s.x+.5-p.x/t>=-5.05,"walked from the plaza through the front entrance without jumping");
   assert.ok(!p.jumpActive);
   for(let n=0;n<155&&s.x+.5-p.x/t>-13;n++)movePlayer(p,world,new Set(["d"]),.025);
   assert.ok(s.x+.5-p.x/t<=-13,"can walk back outside without falling or a step at the threshold");
  }finally{world.assetPlayer=old;}
 });
 test("saving aboard Route 1 restores the same consist at its live position after being offline",async()=>{
  const {world,expedition,route}=await makeWorld(),t=world.tileSize,from=route.stops.get("willowfin-central"),to=route.stops.get("starlight-boardwalk");
  const make=now=>{
   const p=createPlayer(world);Object.assign(p,{x:(from.x+.5)*t,y:(from.y+1.5)*t,mapId:"outside",equipment:{extraSnapshot:()=>({}),slots:{}}});
   return {world,player:p,expedition,now,clock:{minutes:153},tools:{currentType:null},inventory:{slots:[],coins:0,unlockedSlots:30,selected:0},
    messages:{snapshot:()=>[]},terminalClockSource(){return this.now;},get scene(){return world.interiors[p.mapId]??world;},
    location:{},notify(){},combat:{hostile:()=>false,stop(){}},workQueue:{cancel(){}},clearKeys(){}};
  };
  const g=make(153.30);g.terminalOneTicket={route:"route-1",from:from.stationId};assert.ok(boardTerminal(g,from,to,()=>{}));
  g.player.y=11.3*t;g.player.facing="down";const p0=g.scene.railPosition;
  const data=JSON.parse(JSON.stringify(captureRailRide(g)));assert.equal(data.route,"route-1");assert.equal(data.fleetIndex,g.railRide.fleetIndex);
  const before=make(153.30),unused={};
  before.terminalOneTicket={route:"route-1",from:from.stationId};captureRailTravel(before,unused);
  const atStation=make(226.5);assert.equal(restoreRailTravel(atStation,JSON.parse(JSON.stringify(unused))),false);
  assert.deepEqual(atStation.terminalOneTicket,before.terminalOneTicket,"unused ticket has no logout or departure expiry when not aboard");
  assert.equal(restoreRailTravel(atStation,{routeOneTicket:{route:"bogus",from:from.stationId}}),false);assert.equal(atStation.terminalOneTicket,null);
  const features={};captureRailTravel(g,features);
  const pending=make(153.40);assert.ok(restoreRailTravel(pending,JSON.parse(JSON.stringify(features))));
  assert.deepEqual(pending.terminalOneTicket,g.terminalOneTicket,"logging back in before departure does not punch the ticket");
  pending.player.y=COACH.doorZ*t;assert.ok(interactRail(pending));assert.equal(pending.player.mapId,"outside");
  assert.deepEqual(pending.terminalOneTicket,g.terminalOneTicket,"leaving before departure still does not punch the ticket");
  const reloaded=make(226.5);assert.ok(restoreRailTravel(reloaded,JSON.parse(JSON.stringify(features))));
  assert.equal(reloaded.terminalOneTicket,null,"departure while logged out punches the ticket as the train continues");
  const departed={...features};captureRailTravel(reloaded,departed);assert.equal(departed.routeOneTicket,null);assert.equal(departed.routeOneRide.pendingDeparture,undefined);
  assert.equal(reloaded.scene.railPosition.id,p0.id);
  assert.equal(reloaded.railRide.to.stationId,to.stationId);
  assert.ok(Math.hypot(reloaded.scene.railPosition.x-p0.x,reloaded.scene.railPosition.z-p0.z)>20);
  assert.equal(reloaded.scene.railPosition.x,terminalOnePose(world,reloaded.now,data.fleetIndex).x);
  assert.ok(Math.abs(reloaded.player.y/t-11.3)<.002);assert.equal(reloaded.player.facing,"down");
  assert.equal(reloaded.railRide.circuitAt,null,"offline time does not award the uninterrupted ride challenge");
  const blocked=make(227);assert.equal(restoreRailRide(blocked,{...data,fleetIndex:99}),false);assert.equal(blocked.player.mapId,"outside");
  const badSeat=make(228);assert.ok(restoreRailRide(badSeat,{...departed.routeOneRide,x:-9999,z:-9999}));assert.equal(badSeat.player.x/t,COACH_SIZE.width/2,"invalid saved spots fall back to the aisle");
  badSeat.player.mapId="outside";assert.equal(captureRailRide(badSeat),null);
 });

test("using the ticket or leaving a coach never triggers farm save protection",async()=>{
 const {farmLoss}=await import("../rpg/script/save-protection.js");
 const old={position:{farmEstateVersion:1,farmTiles:[{x:1,y:1}],farmLand:["lesson"]},features:{routeOneTicket:{route:"route-1",from:"willowfin-central"},routeOneRide:{route:"route-1"},construction:{xp:5}}};
 const next={position:old.position,features:{routeOneTicket:null,routeOneRide:null,construction:{xp:5}}};
 assert.ok(Object.keys(old.features).every(k=>Object.hasOwn(next.features,k)),"retains all keys required by the deployed Firestore rule");
 assert.deepEqual(farmLoss(old,next),[]);
 assert.ok(farmLoss(old,{...next,features:{}}).includes("feature namespace"));
 assert.ok(farmLoss(old,{...next,position:{...old.position,farmTiles:[]}}).includes("tilled plots"));
});

test("the reported Willowfin entrance ditch and both lawn shoulders are level with the apron",async()=>{
 const {world,route}=await makeWorld(),{globalTileFromAddress}=await import("../rpg/script/tile-coordinates.js"),{walkHeight}=await import("../rpg/script/landscape-3d.js");
 const p=globalTileFromAddress(48,46,20,16),s=route.stops.get("willowfin-central");
 assert.deepEqual(p,{x:20,z:-32});
 for(let dx=-3;dx<=3;dx+=.25)for(let dz=-3;dz<=3;dz+=.25)
  assert.ok(Math.abs(walkHeight(world,p.x+dx,p.z+dz)-s.height-.02)<.02,"forecourt has no depression at "+[p.x+dx,p.z+dz]);
 const t=world.tileSize,q=createPlayer(world),old=world.assetPlayer;
 try{
  world.assetPlayer=q;Object.assign(q,{x:20.5*t,y:-31.5*t,mapId:"outside",facing:"up"});q.stats.stamina=0;
  for(let i=0;i<90&&q.y/t> -34.38;i++)movePlayer(q,world,new Set(["w"]),.024);
  assert.ok(q.y/t< -34.30,"walked across the repaired shoulder");
  for(let i=0;i<140&&q.x/t>13.1;i++)movePlayer(q,world,new Set(["a"]),.024);
  assert.ok(q.x/t<13.25&&!q.jumpActive&&!q.needsRecovery,"walked from screenshot tile through the main doors with no jump");
 }finally{world.assetPlayer=old;}
});

test("a Route 1 walk-on commits at the sill and retains an off-center approach",async()=>{
 const {world}=await makeWorld(),{terminalWalkDoors,crossesTrainDoor,railVestibulePoint,BOARD_EDGE}=await import("../rpg/script/terminal-boarding.js");
 const station=world.terminalOne.stops.get("willowfin-central"),d=terminalWalkDoors(world,station.x+.5,station.y+.5,153.48)[0];
 assert.ok(d);const before=d.ground(BOARD_EDGE+.10),onStep=d.ground(BOARD_EDGE+.015),inside=d.ground(BOARD_EDGE-.055),offset=.19;
 const q={x:inside.x+d.fx*offset,z:inside.z+d.fz*offset};
 const p={x:before.x+d.fx*offset,z:before.z+d.fz*offset};
 assert.equal(crossesTrainDoor(d,p.x,p.z,onStep.x+d.fx*offset,onStep.z+d.fz*offset),false);
 assert.equal(crossesTrainDoor(d,p.x,p.z,q.x,q.z),true);
 const entry=railVestibulePoint(d,q.x,q.z);
 assert.ok(Math.abs(entry.z-COACH.doorZ-offset)<1e-8,"no lateral recenter on handoff");
});

test("all normal-speed test trains clear one another, including Boardwalk's shared platform",async()=>{
 const {world}=await makeWorld();
 let lowest=Infinity,problem;
 for(let i=0;i<TERMINAL_PREVIEW.cycle*120;i++){
  const minute=125+i/120,fleet=terminalOneFleet(world,minute,TERMINAL_PREVIEW);
  assert.equal(fleet.length,terminalFleetSize(TERMINAL_PREVIEW));
  for(let a=0;a<fleet.length;a++)for(let b=a+1;b<fleet.length;b++){
   const p=fleet[a],q=fleet[b];
   if(Math.hypot(p.x-q.x,p.z-q.z)>EXPRESS_HALF_LENGTH*2+1)continue;
   for(let c=0;c<3;c++)for(let d=0;d<3;d++){
    const u=terminalExpressCarAt(p,c),v=terminalExpressCarAt(q,d);
    if(Math.abs(u.y-v.y)>EXPRESS_CLEAR_HEIGHT||Math.hypot(u.x-v.x,u.z-v.z)>EXPRESS_CLEAR_LENGTH+1)continue;
    const sep=(a,b)=>{const n=Math.hypot(a.dx,a.dz)||1,x=(b.x-a.x)*a.dx/n+(b.z-a.z)*a.dz/n,z=(b.z-a.z)*a.dx/n-(b.x-a.x)*a.dz/n;return Math.max(Math.abs(x)/EXPRESS_CLEAR_LENGTH,Math.abs(z)/EXPRESS_CLEAR_WIDTH);};
    const value=Math.max(sep(u,v),sep(v,u));
    if(value<lowest){lowest=value;problem={minute,p:{a:p.schedule.from,b:p.schedule.to,x:p.x,z:p.z,remaining:p.remaining},q:{a:q.schedule.from,b:q.schedule.to,x:q.x,z:q.z,remaining:q.remaining},u,v};}
   }
  }
 }
 assert.ok(lowest>=1,"test coaches overlap: "+JSON.stringify(problem));
});

test("Westwood's bridge joins the two platforms on foot, clear above moving train height",async()=>{
 const {world,route}=await makeWorld(),{walkHeight}=await import("../rpg/script/landscape-3d.js"),{WESTWOOD_LINK:b}=await import("../rpg/script/terminal-public-layout.js");
 const west=route.stops.get("terminal-one-intermediate"),t=world.tileSize,p=createPlayer(world),old=world.assetPlayer;
 const u=()=>p.y/t-west.y-.5,v=()=>west.x+.5-p.x/t;
 assert.ok(walkHeight(world,west.x+.5-b.end-.5,west.y+.5)>west.railHeight+EXPRESS_CLEAR_HEIGHT+.1);
 try{
  world.assetPlayer=p;Object.assign(p,{x:(west.x+.5-b.start)*t,y:(west.y+.5+b.near)*t,mapId:"outside"});p.stats.stamina=0;
  for(let i=0;i<165&&v()<b.end+.43;i++)movePlayer(p,world,new Set(["a"]),.027);
  assert.ok(v()>=b.end+.37,"walked up the near stairs");
  for(let i=0;i<185&&u()>b.far+.07;i++)movePlayer(p,world,new Set(["w"]),.027);
  assert.ok(Math.abs(u()-b.far)<.18,"crossed well above both rails");
  for(let i=0;i<165&&v()>b.start+.04;i++)movePlayer(p,world,new Set(["d"]),.027);
  assert.ok(v()<b.start+.15&&!p.jumpActive,"walked down to platform 2 without jumping (u="+u()+", v="+v()+", jump="+p.jumpActive+")");
 }finally{world.assetPlayer=old;}
});

test("walking through connected end doors keeps the same moving train, and resumes in the chosen car",async()=>{
 const {world,route}=await makeWorld(),from=route.stops.get("willowfin-central"),to=route.stops.get("terminal-one-intermediate"),t=world.tileSize;
 const player=Object.assign(createPlayer(world),{x:(from.x+.5)*t,y:(from.y+1.5)*t,mapId:"outside",radius:11});
 let saves=0;
 const g={world,player,terminalOneTicket:{from:from.stationId,route:"route-1"},time:153,
  terminalClockSource(){return this.time;},get scene(){return world.interiors[player.mapId]??world;},
  renderer:{mode:"first",yaw:.24,pitch:.03,setMode(m){this.mode=m;}},location:{},notify(){},combat:{hostile:()=>false,stop(){}},
  workQueue:{cancel(){}},clearKeys(){},saves:{save(){saves++;}}};
 assert.ok(boardTerminal(g,from,to,()=>{}));
 g.time=156;tickRail(g);
 const room=g.scene,ride=g.railRide,center=room.width*.5*t,oldYaw=g.renderer.yaw,oldPitch=g.renderer.pitch;
 assert.equal(room.railCarIndex,1);
 const step=key=>{const {x,y}=player;movePlayer(player,room,new Set([key]),.05);return tryWalkOnTrain(g,x,y);};
 const cross=(key,index)=>{for(let i=0;i<170&&room.railCarIndex!==index;i++)step(key);assert.equal(room.railCarIndex,index);assert.equal(g.railRide.carIndex,index);assert.equal(g.scene,room);assert.equal(g.railRide,ride);};
 // Full-body clearance at the center, with end-wall collisions to either side.
 assert.ok(canOccupy(room,center,.5*t,player.radius));
 assert.ok(!canOccupy(room,center+.6*t,.5*t,player.radius));
 Object.assign(player,{x:center,y:1.6*t});
 cross("w",0);assert.ok(player.y/t>room.height-.3);
 for(let i=0;i<170;i++)step("w");
 assert.equal(room.railCarIndex,0);assert.ok(player.y/t>1);
 cross("s",1);assert.ok(player.y/t<.3);
 cross("s",2);assert.ok(player.y/t<.3);
 for(let i=0;i<170;i++)step("s");
 assert.equal(room.railCarIndex,2);assert.ok(player.y/t<room.height-1);
 assert.equal(g.renderer.yaw,oldYaw);assert.equal(g.renderer.pitch,oldPitch);
 assert.ok(!player.jumpActive&&saves>=4);
 const snapshot=captureRailRide(g);
 assert.equal(snapshot.carIndex,2);assert.equal(snapshot.fleetIndex,ride.fleetIndex);
 assert.ok(restoreRailRide(g,snapshot));
 assert.equal(g.scene.railCarIndex,2);assert.equal(g.railRide.carIndex,2);assert.equal(g.railRide.fleetIndex,ride.fleetIndex);
});

test("Route 1 relocates whole trees on both tracks, curves, and the Willowfin turnback",async()=>{
 const {world,route,expedition}=await makeWorld();
 assert.ok(route.relocatedTrees.size>20,"nearby woodland is relocated");
 assert.equal(route.relocatedTrees.size,route.railTreeCount,"every affected tree gets a new position");
 const original=WILLOWFIN_CENTRAL.x+","+WILLOWFIN_CENTRAL.y,oak=route.relocatedTreeSources.get(original);
 assert.ok(oak,"an edited tree by the station also moves as a whole tree");
 assert.equal(expedition.treeAt(oak.x,oak.y)?.type,"oak");
 for(const key of route.treeClearance){
  const [x,y]=key.split(",").map(Number);
  assert.equal(world.treeByTile[world.visualTile(x,y)],undefined,key+" must look clear");
  assert.equal(expedition.treeAt(x,y),null);
  assert.equal(world.trees.has(key),false);
 }
 for(const [key,moved] of route.relocatedTrees){
  assert.ok(!route.treeClearance.has(key)&&!route.cleared.has(key));
  assert.equal(world.visualTile(moved.x,moved.y),moved.tile);
  assert.ok(expedition.treeAt(moved.x,moved.y));
 }
 world.streamTreeDamage.set(oak.x+","+oak.y,0);
 try{assert.equal(expedition.treeAt(oak.x,oak.y),null);assert.notEqual(world.visualTile(oak.x,oak.y),world.treeTypes.oak.tile);}
 finally{world.streamTreeDamage.delete(oak.x+","+oak.y);}
 // Sample actual coach corners with another two tiles for a complete crown.
 for(let min=125;min<155;min+=.01){
  const pose=terminalOnePose(world,min);
  for(let car=0;car<3;car++){
   const p=terminalExpressCarAt(pose,car),n=Math.hypot(p.dx,p.dz),fx=p.dx/n,fz=p.dz/n;
   for(const side of [-1,1])for(const end of [-3.3,0,3.3]){
    const x=p.x+fx*end-fz*side*.88,z=p.z+fz*end+fx*side*.88;
    for(let b=Math.floor(z-2);b<=Math.floor(z+2);b++)for(let a=Math.floor(x-2);a<=Math.floor(x+2);a++){
     if(Math.hypot(a+.5-x,b+.5-z)<=2)assert.ok(route.treeClearance.has(a+","+b),"Coach clearance at "+a+","+b+" time "+min);
    }
   }
  }
 }
});

test("all coaches have a real platform door in both directions and the preview termini stop for thirty seconds",async()=>{
 const {world,route}=await makeWorld(),{terminalWalkDoors}=await import("../rpg/script/terminal-boarding.js");
 for(const k of [0,3])for(const [a,b,f,d] of TERMINAL_PREVIEW.slots)if(f===k&&d===k)assert.ok(Math.abs((b-a)*60-30)<1e-8);
 for(const start of [125,155])for(const [a,b,f,d] of TERMINAL_ONE.slots){
  if(f!==d)continue;
  const s=route.stops.get(TERMINAL_ONE.stationIds[f]),minute=start+(a+b)/2;
  const pose=terminalOnePose(world,minute,0,TERMINAL_ONE);
  const doors=terminalWalkDoors(world,s.x+.5,s.y+.5,minute).filter(door=>door.train.id===pose.id);
  assert.deepEqual(doors.map(door=>door.car),[0,1,2],s.stationName+" has all coach doors");
  for(const door of doors){
   const p=door.ground(1.30);
   assert.ok(canOccupy(world,p.x*world.tileSize,p.z*world.tileSize,11,{terrainSlopes:true,railArrival:true}),"Walkable platform outside "+s.stationName+" door "+door.car);
  }
 }
});

test("the onboard renderer opens only the platform-side doors on every car",async()=>{
 const {world}=await makeWorld(),{ThreeWorld}=await import("../rpg/script/world-view-3d.js"),
  {expressPlatformSide}=await import("../rpg/script/terminal-boarding.js"),T=await import("../rpg/vendor/three/three.module.min.js");
 const view={T,doorRoot:new T.Group(),piece:()=>{}},proto=ThreeWorld.prototype;
 proto.buildCoachSideDoor.call(view,COACH.wall,-1);proto.buildCoachSideDoor.call(view,COACH_SIZE.width-COACH.wall,1);
 const closed=view.doorRoot.children.map(p=>p.position.z);
 for(const minute of [154,184])for(const i of [0,1,2]){
  const p=terminalOnePose(world,minute,0,TERMINAL_ONE),car=terminalExpressCarAt(p,i),side=expressPlatformSide(p,Math.atan2(-car.dx,-car.dz));
  proto.updateCoachSideDoors.call(view,{terminalCar:true,railCarIndex:i,railPosition:p});
  view.doorRoot.children.forEach((group,j)=>assert.equal(group.position.z!==closed[j],group.userData.coachSideDoor.side===side));
 }
 proto.updateCoachSideDoors.call(view,{terminalCar:true,railCarIndex:1,railPosition:terminalOnePose(world,125.5,0,TERMINAL_ONE)});
 assert.deepEqual(view.doorRoot.children.map(p=>p.position.z),closed);
});

test("Boardwalk arrivals have a wide step-free route over the rails and into the park",async()=>{
 const {world,route}=await makeWorld(),s=route.stops.get("starlight-boardwalk"),t=world.tileSize;
 const {walkHeight}=await import("../rpg/script/landscape-3d.js"),{BOARDWALK_WALK:B}=await import("../rpg/script/terminal-public-layout.js"),{PARK_ORIGIN,PARK_SIZE,PARK_OUTDOOR_HEIGHT}=await import("../rpg/script/theme-park-world.js");
 const player=createPlayer(world),old=world.assetPlayer;
 const px=()=>player.x/t-s.x-.5,pz=()=>player.y/t-s.y-.5;
 const go=(key,condition)=>{for(let i=0;i<420&&!condition();i++)movePlayer(player,world,new Set([key]),.025);assert.ok(condition(),key+" got stuck at "+px()+","+pz());};
 try{
  world.assetPlayer=player;
  for(const [u,v] of [[1.35,-4.8],[1.35,4.8],[1.35,0]]){
   Object.assign(player,{x:(s.x+.5+u)*t,y:(s.y+.5+v)*t,mapId:"outside",boardwalkRailVisit:true});player.stats.stamina=0;
   go("d",()=>px()>=3.40);
   if(v<0)go("s",()=>pz()>-.10);if(v>0)go("w",()=>pz()<.10);
   go("d",()=>px()>=B.u-.10);
   go("w",()=>pz()<=B.north-.60);
   assert.ok(!player.jumpActive);
  }
  assert.equal(world.accessTile(s.x+12,s.y-12,player),true,"bridge enters over the old perimeter");
  assert.equal(canOccupy(world,(s.x+.5+B.u+B.half)*t,(s.y+.5-11)*t,player.radius,{terrainSlopes:true}),false,"railings block stepping off the bridge");
  let cross=0;
  for(const line of [route.line,route.returnLine])for(const pt of line){
   if(pt.x>=PARK_ORIGIN.x&&pt.x<PARK_ORIGIN.x+PARK_SIZE.width&&pt.z>=PARK_ORIGIN.y)assert.ok(pt.z>PARK_ORIGIN.y+PARK_OUTDOOR_HEIGHT+.85,"track kept clear of the park fence");
   if(Math.abs(pt.x-s.x-.5-B.u)<B.half+.9&&Math.abs(pt.z-s.y-.5)<16&&pt.z<s.y-5){
    cross++;assert.ok(walkHeight(world,s.x+.5+B.u,pt.z)>=pt.y+EXPRESS_CLEAR_HEIGHT+.32,"deck and supports clear whole coach");
   }
  }
  assert.ok(cross>2);
  for(const path of [route.line,route.returnLine])for(const pt of path)for(const v of B.piers)for(const side of [-1,1])assert.ok(Math.hypot(pt.x-s.x-.5-B.u-side*1.07,pt.z-s.y-.5-v)>1.29,"bridge piers are clear of the track");
  go("s",()=>pz()>=-.16);go("a",()=>px()<=1.70);
 }finally{world.assetPlayer=old;}
});

test("a valid rail visit saved in a newly fenced Boardwalk tile recovers to the platform, not Willowfin",async()=>{
 const {world,route}=await makeWorld(),{safeBoardwalkSavePosition}=await import("../rpg/script/terminal-public-layout.js");
 const s=route.stops.get("starlight-boardwalk"),tile=world.tileSize,p=createPlayer(world);
 const x=(s.x+.5+1.35)*tile,y=(s.y+.5-5.51)*tile;
 const walker=(a,b)=>canOccupy(world,a,b,p.radius,{terrainSlopes:true,railArrival:true});
 assert.equal(safeBoardwalkSavePosition(world,p,x,y,walker),null,"no shortcut without an earned visit");
 const old=world.assetPlayer;
 try{
  world.assetPlayer=p;p.boardwalkRailVisit=true;
  assert.equal(canOccupy(world,x,y,p.radius,{terrainSlopes:true}),false,"new railing invalidates this old save spot");
  const dest=safeBoardwalkSavePosition(world,p,x,y,walker);
  assert.ok(dest&&canOccupy(world,dest.x,dest.y,p.radius,{terrainSlopes:true}));
  assert.ok(Math.abs(dest.x/tile-s.x-.5)<4,"stays on the Boardwalk platform");
  assert.equal(safeBoardwalkSavePosition(world,p,0,0),null);
 }finally{world.assetPlayer=old;}
});

test("ticket booth fast travel reaches every other station, preserves ticket, and blocks Traveler mode at execution",async()=>{
 const {world,route}=await makeWorld(),srv=await import("../rpg/script/terminal-one-services.js"),t=world.tileSize;
 const origin=route.stops.get("willowfin-central"),desk=srv.TERMINAL_DESKS.find(d=>d.id==="tickets");
 const px=(origin.x+.5-desk.useV)*t,py=(origin.y+.5+desk.useU)*t;
 const player={x:px,y:py,mapId:"outside",radius:11},oldPlayer=world.assetPlayer;
 const ticket={from:origin.stationId,route:"route-1"};
 let saves=0,allowSave=true;
 const game={world,scene:world,active:true,player,terminalOneTicket:ticket,featureState:{},
  saves:{flush:async()=>{saves++;return allowSave;}}};
 try{
  world.assetPlayer=player;
  assert.equal(srv.stationFastTravelDestinations(game,origin).length,3);
  const boardwalk=route.stops.get("starlight-boardwalk");
  game.featureState.characterMode={traveler:true};
  assert.deepEqual(srv.stationFastTravelDestinations(game,origin),[]);
  assert.match(await srv.fastTravelFromStation(game,origin,boardwalk),/Traveler/);
  assert.equal(saves,0);
  game.featureState.characterMode={traveler:false};
  for(const to of srv.stationFastTravelDestinations(game,origin)){
   Object.assign(player,{x:px,y:py,boardwalkRailVisit:false});
   assert.equal(await srv.fastTravelFromStation(game,origin,to),null);
   assert.equal(srv.terminalServiceNear(game,to)?.id,"dispatch","arrival beside the destination's dispatch kiosk");
   assert.equal(player.boardwalkRailVisit,to===boardwalk);
   assert.equal(game.terminalOneTicket,ticket,"does not consume the traveler's train ticket");
   assert.equal(await srv.fastTravelFromStation(game,to,origin),null,"return from regional kiosk");
   assert.equal(srv.terminalServiceNear(game,origin)?.id,"tickets");
   assert.equal(player.boardwalkRailVisit,false);
  }
  assert.equal(saves,6);
  allowSave=false;
  const before={x:player.x,y:player.y,boardwalkRailVisit:player.boardwalkRailVisit};
  assert.match(await srv.fastTravelFromStation(game,origin,boardwalk),/could not be saved/);
  assert.deepEqual({x:player.x,y:player.y,boardwalkRailVisit:player.boardwalkRailVisit},before);
  player.x+=20*t;
  assert.match(await srv.fastTravelFromStation(game,origin,boardwalk),/ticket booth/);
  assert.equal(saves,7);
 }finally{world.assetPlayer=oldPlayer;}
});

test("Boardwalk's revised platform and guardrails clear the full train sweep",async()=>{
 const {world,route}=await makeWorld(),s=route.stops.get("starlight-boardwalk"),
  {BOARDWALK_WALK:b,boardwalkGuardRuns,boardwalkFootbridgeBlocked,boardwalkRetiredPlatform}=await import("../rpg/script/terminal-public-layout.js"),
  x=s.x+.5,z=s.y+.5;
 const guards=[];
 for(const [u,a,v,c] of boardwalkGuardRuns())for(let q=0;q<=1.01;q+=.125){
  const along=u+(v-u)*q,across=a+(c-a)*q;
  assert.ok(boardwalkFootbridgeBlocked(world,x+along,z+across,.18));
  guards.push({x:x+along,z:z+across,y:s.height-.11,radius:.055});
 }
 const edge=Array.from({length:51},(_,i)=>({x:x+b.platformLip,z:z+b.platformNorth+i*(b.platformSouth-b.platformNorth)/50,y:s.height-.12,radius:.04}));
 for(const timetable of [TERMINAL_ONE,TERMINAL_PREVIEW])for(const [a,c,f,d] of timetable.slots)if(f===2||d===2)for(let u=a;u<c;u+=.006){
  const p=terminalOnePose(world,125+u,0,timetable);
  if(!p||Math.hypot(p.x-x,p.z-z)>24)continue;
  for(const q of [...edge,...guards])assert.ok(!railBodyOverlap(q,{...p,waiting:false}),"train clear at "+(q.x-x)+","+(q.z-z));
 }
 assert.ok(boardwalkRetiredPlatform(world,x+2,z-6.55));
 assert.equal(boardwalkFootbridgeBlocked(world,x+b.u,z,.20),false,"bridge route stays open");
});
