import {railBodyOverlap,railSweepImpact,tickRailImpact} from "../rpg/script/rail-impact.js";
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {TERMINAL_ONE,terminalOneDepartures,terminalOneServiceAt,validateTerminalOneSchedule,STATION_DWELL_MINUTES,planTerminalArrival,railServiceMinute,railWallMinute,nextTerminalArrival} from "../rpg/script/terminal-one-schedule.js";
import {installTerminalOne,terminalOnePose,WILLOWFIN_CENTRAL} from "../rpg/script/terminal-one-route.js";
import {applyRailEdit,railPath,railKey,railPorts,railEdge} from "../rpg/script/railway.js";
import {liveTrains,buildServices} from "../rpg/script/railway-service.js";
import {boardTerminal,interactRail,tickRail,nearbyStation} from "../rpg/script/railway-travel.js";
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
  fixture={world,expedition,route:installTerminalOne(world)};return fixture;
 }finally{globalThis.fetch=fetchBefore;console.warn=warn;}
}
test("the timetable repeats, boards both directions, and rejects overlaps at midnight",()=>{
 assert.deepEqual(validateTerminalOneSchedule(),[]);
 assert.deepEqual(TERMINAL_ONE.origins,[125,365,605,845,1085,1325]);
 assert.match(validateTerminalOneSchedule({...TERMINAL_ONE,origins:[20,1410]}).join(),/midnight/);
 assert.equal(terminalOneServiceAt(125).phase,"moving");
 assert.equal(terminalOneServiceAt(158).phase,"dwell");
 assert.equal(terminalOneServiceAt(246).direction,-1);
 assert.equal(terminalOneServiceAt(360).phase,"turnaround");
 assert.deepEqual(terminalOneDepartures("willowfin-central",1439,2).map(x=>x.minute),[1561,1801]);
 assert.deepEqual(terminalOneDepartures("terminal-one-intermediate",125,2).map(x=>x.destination),["terminal-one-coast","willowfin-central"]);
 for(let minute=-20;minute<1460;minute+=.25)assert.ok(terminalOneServiceAt(minute),"schedule remains consistent over midnight");
});
test("one contiguous public track, paired rail joints, four accessible stops, and no duplicate trains",async()=>{
 const {world,route}=await makeWorld(),{tiles,stops}=route,t=world.tileSize;
 assert.equal(stops.size,4);assert.deepEqual(route.indexes.slice(1).map((n,i)=>Math.round((route.metric[n]-route.metric[route.indexes[i]])/24)),[25,35,23]);
 assert.deepEqual([...stops.values()].map(s=>s.stationName),["Willowfin Central","Westwood","Starlight Boardwalk","Saltglass Bay"]);
 for(const id of ["terminal-one-intermediate","terminal-one-coast"]){const s=stops.get(id);assert.equal(world.areaAt(s.x,s.y).name,s.stationName);}
 for(let i=1;i<tiles.length;i++){
  const a=tiles[i-1],b=tiles[i],dx=b.x-a.x,dy=b.y-a.y,d=dy<0?0:dx>0?1:dy>0?2:3;
  assert.equal(Math.abs(dx)+Math.abs(dy),1);assert.ok(railPorts(a).includes(d)&&railPorts(b).includes((d+2)%4));
  assert.equal(railEdge(a,d),railEdge(b,(d+2)%4));
  assert.ok(Math.abs(a.height-b.height)<.111);
  assert.equal(world.areaAt(b.x,b.y).memberOnly,false);
 }
 for(const s of stops.values())assert.ok(canOccupy(world,(s.x+(s.rotation?0:1)+.5)*t,(s.y+(s.rotation?1:0)+.5)*t,11,{terrainSlopes:true}),s.stationName+" is walkable from its platform");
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
  assert.equal(trains.filter(x=>x.terminal).length,1);
  assert.ok(Number.isFinite(trains[0].x)&&Number.isFinite(trains[0].z));
 }
 assert.equal(world.portals.some(p=>p.target==="starlight-boardwalk"),false);
 const a=terminalOnePose(world,6),b=terminalOnePose(world,18);
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>30);
});
test("rail clock drives first-person boarding and arrival, with a real overworld disembark",async()=>{
 const {world,expedition,route}=await makeWorld(),from=route.stops.get("willowfin-central"),to=route.stops.get("starlight-boardwalk");
 const t=world.tileSize,player={x:(from.x+.5)*t,y:(from.y+1.5)*t,mapId:"outside",radius:11};
 const g={world,expedition,player,terminalOneTicket:{from:from.stationId,to:to.stationId},clock:{minutes:360,fraction:0},active:true,renderer:{mode:"third",setMode(m){this.mode=m;}},
  terminalClockSource(){return this.clock.minutes+this.clock.fraction;},get scene(){return world.interiors[player.mapId]??world;},notify(){},location:{},combat:{hostile:()=>false,stop(){}},workQueue:{cancel(){}},clearKeys(){}};
 assert.ok(boardTerminal(g,from,to,()=>{}));assert.equal(g.renderer.mode,"first");assert.equal(g.renderer.railCameraLock,true);
 assert.equal(g.railRide.origin.mapId,"outside");assert.equal(g.scene.terminalCar,true);
 const start=g.scene.railPosition;g.clock.minutes=380;tickRail(g,0);assert.notEqual(g.scene.railPosition.x,start.x);
 g.clock.minutes=442;tickRail(g,0);assert.equal(g.railRide.arrived,true);
 assert.equal(interactRail(g),true);assert.equal(g.scene,world);
 assert.ok(Math.hypot(player.x/t-(to.x+.5),player.y/t-(to.y+.5))<=2);
 assert.equal(g.renderer.railCameraLock,false);assert.equal(g.renderer.mode,"third");
 assert.equal(world.terminalOneClock,442);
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

test("Willowfin boards and unloads during one five-minute stop before turning",async()=>{
 const {world,route}=await makeWorld(),pose=t=>terminalOnePose(world,t);
 for(const t of [356,359,360.999]){assert.equal(pose(t).schedule.direction,1);assert.equal(pose(t).waiting,true);}
 assert.equal(pose(361).station,null);
 assert.equal(pose(363).waiting,false);
 assert.ok(pose(363).x>20);
 assert.ok(route.turnback.line.some(p=>p.x>33&&p.z<-54));
 assert.ok(route.turnback.loop.line.every(p=>world.streamGroundTile(Math.floor(p.x),Math.floor(p.z))!=="W"&&!world.buildings.some(b=>p.x>b.x-.85&&p.x<b.x+(b.width??1)+.85&&p.z>b.y-.85&&p.z<b.y+(b.height??1)+.85)));
 for(const t of [355.999,360.999,364.999,595.999,600.999,604.999]){
  const a=pose(t),b=pose(t+.002);
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.06);
  assert.ok((a.dx*b.dx+a.dz*b.dz)*a.physicalFacing*b.physicalFacing>0,"cab continuity at "+t);
 }
 assert.ok([...world.railway.values()].some(a=>a.alignment&&a.turnoutPieces?.length===2));
});

test("an edited arrival uses the same continuous track pose, gates, dwell, and board time",async()=>{
 const {world,route}=await makeWorld(),station="terminal-one-intermediate",now=141;
 assert.match(planTerminalArrival(station,now,4).error,/5/);
 assert.match(planTerminalArrival("terminal-one-coast",now,5).error,/current position/);
 const {plan,eta}=planTerminalArrival(station,now,8);
 assert.equal(eta,149);
 const pose=t=>terminalOnePose(world,railServiceMinute(t,plan));
 assert.deepEqual(pose(now),terminalOnePose(world,now));
 assert.equal(pose(eta-.001).waiting,false);
 assert.equal(pose(eta).station,route.stops.get(station));
 assert.equal(pose(eta+STATION_DWELL_MINUTES-.001).waiting,true);
 assert.equal(pose(eta+STATION_DWELL_MINUTES).waiting,false);
 assert.equal(railWallMinute(terminalOneDepartures(station,railServiceMinute(now,plan),1)[0].minute,plan),eta+5);
 assert.match(planTerminalArrival(station,now+1,10,plan).error,/already scheduled/);
 for(let t=now+.2;t<eta-.2;t+=.2){
  const a=pose(t),b=pose(t+.1);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>0);
 }
 assert.ok(nextTerminalArrival("willowfin-central",1439).arrive>1439);
 for(const [a,b,f,to] of TERMINAL_ONE.slots){
  if(f!==to)continue;
  const at=125+a;
  assert.equal(terminalOnePose(world,at).waiting,true);
  assert.equal(terminalOnePose(world,at+5-.001).waiting,true);
  assert.equal(terminalOnePose(world,at+5).waiting,false);
 }
});

test("all four kiosk access points are walkable and select the matching station",async()=>{
 const {world,route}=await makeWorld(),t=world.tileSize;
 const {terminalServiceNear}=await import("../rpg/script/terminal-one-services.js");
 for(const stop of route.stops.values()){
  const [u,v]=stop.stationId==="willowfin-central"?[12.73,-3.75]:[6.54,2.12];
  const x=(stop.x+.5+(stop.rotation===1?-v:u))*t,y=(stop.y+.5+(stop.rotation===1?u:v))*t;
  const g={world,scene:world,player:{x,y}};
  assert.equal(nearbyStation(g),stop);
  assert.ok(canOccupy(world,x,y,11,{terrainSlopes:true}),stop.stationName+" kiosk is reachable");
  assert.equal(terminalServiceNear(g,stop)?.id,"dispatch");
  if(stop.stationId==="willowfin-central")for(let f=0;f<=1;f+=.05){const u=11.12+(12.73-11.12)*f,v=-7+(-3.75+7)*f;assert.ok(canOccupy(world,(stop.x+.5-v)*t,(stop.y+.5+u)*t,11,{terrainSlopes:true}),"clear line from main entrance to kiosk");}
 }
});

test("physical contact from a moving train uses normal defeat; stopped trains, riders, and bystanders are safe",async()=>{
 const {world}=await makeWorld(),t=world.tileSize,depart=TERMINAL_ONE.origins[1],q=terminalOnePose(world,depart+.09);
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
 const stopped=make();frame(stopped,1000,depart-5.10);assert.equal(frame(stopped,1050,depart-5.05),false);
 const stale=make();frame(stale,1000,depart-.50);assert.equal(frame(stale,1050,depart+.09),false);
 const body={x:0,z:0,y:0,radius:11/48},cab={terminal:true,dx:1,dz:0,physicalFacing:1,x:0,y:0,z:0,waiting:false};
 assert.equal(railBodyOverlap(body,{...cab,waiting:true}),false);
 assert.equal(railBodyOverlap({...body,y:-3.82},cab),false,"the same XY beneath the tracks is safe");
 assert.equal(railBodyOverlap({...body,y:1.25},cab),false);
 assert.equal(railSweepImpact(body,body,u=>({...cab,x:-3+u*6}),.2),true);
 assert.equal(railSweepImpact(body,body,u=>({...cab,x:-3+u*6}),4),false);
});
