import {RAIL_PREVIEW_ENABLED} from "./terminal-rail-preview.js?v=forecourt-1-extra-trains-1";
import {COACH,COACH_SIZE,coachNeighborIndex,coachBlocked} from "./passenger-coach-layout.js?v=clear-aisle-1-boarding-solid-1-coach-display-1-all-coach-doors-1";
import {crossesTrainDoor,terminalWalkDoors,stoppedTrainContact,railDoorDepth,railVestibulePoint,withinRailDoor,BOARD_EDGE} from "./terminal-boarding.js?v=walk-on-1-full-size-1-level-boarding-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {walkHeight} from "./landscape-3d.js?v=station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-boardwalk-access-1-boardwalk-guards-1";
import {sitOnChair} from "./chair-seating.js?v=chairs-1-clear-aisle-1-boarding-solid-1-vestibule-scale-1";
import {achievementEvent} from "./achievements.js?v=route-circuit-1";
import {BOARDWALK_RAIL_STATION} from "./theme-park-world.js?v=rail-pass-1-boardwalk-access-1-boardwalk-gardens-1-law-garden-1-whole-park-1-ride-queues-1";
import {stationRoomAt} from "./terminal-public-layout.js?v=station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {terminalTicketSnapshot,consumeTerminalTicket,interactStationService,terminalPlatformNear,terminalTicketValid,terminalNow,terminalLocalTime,terminalRailTiming} from "./terminal-one-services.js?v=route-tickets-1-walk-on-1-full-size-1-level-boarding-1-persist-fare-1-east-loop-1-forecourt-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-station-fast-travel-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1";
import {formatTime} from "./calendar.js";
import {TERMINAL_ONE,TERMINAL_PREVIEW,ACTIVE_TERMINAL,terminalFleetSize,terminalOneDepartures,fleetNextArrival} from "./terminal-one-schedule.js?v=fleet-1-east-loop-1-extra-trains-1-all-coach-doors-1";
import {terminalOnePose,terminalOneFleet,terminalExpressCarAt} from "./terminal-one-route.js?v=coach-1-graded-ribbon-1-station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {stations} from "./railway.js";
import {departures,serviceState,liveTrains} from "./railway-service.js?v=fleet-1-coach-1-full-size-1-level-boarding-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {canOccupy} from "./world.js?v=reward-art-1-catalog-art-2-pc-art-3-rail-pass-1-clear-aisle-1-station-approach-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-ride-queues-1";
const ID="rail-passenger";
const clock=terminalNow;
const allowed=(g,a)=>{const area=g.world.areaAt?.(a.x,a.y);return !!area&&(!area.memberOnly||g.player.paidMembership);};
export function nearbyStation(g){
 if(!g.world||!g.player||g.scene!==g.world)return null;
 const p=g.player,t=g.world.tileSize;
 const delta=a=>[p.x/t-a.x-.5,p.y/t-a.y-.5],distance=a=>Math.hypot(...delta(a));
 const near=a=>{
  const [x,z]=delta(a),[across,along]=a.rotation===1?[z,x]:[x,z];
  return distance(a)<2.5||a.stationId==="willowfin-central"&&!!stationRoomAt(across,-along,.1)||a.terminal&&across>2.8&&across<(a.stationId===BOARDWALK_RAIL_STATION?12.8:8.4)&&Math.abs(along)<4.6;
 };
 return stations(g.world).filter(a=>allowed(g,a)&&near(a)).sort((a,b)=>distance(a)-distance(b))[0]??null;
}
function landing(g,a){const w=g.world,t=w.tileSize;for(let r=1;r<=3;r++)for(const [dx,dy] of [...(a.terminal?[a.rotation===1?[0,1]:[1,0]]:[]),[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=a.x+dx*r,y=a.y+dy*r;if(!allowed(g,{x,y}))continue;const px=(x+.5)*t,py=(y+.5)*t;if(canOccupy(w,px,py,g.player.radius,{terrainSlopes:true,railArrival:a.stationId===BOARDWALK_RAIL_STATION}))return {x:px,y:py,mapId:"outside",facing:"down"};}return null;}
export function stationInterior(w,a){const n=a.stationSize??2,width=8+n*2,height=8+n*3;return {id:"rail-station-"+a.stationId,name:a.stationName,railStation:true,stationId:a.stationId,stationSize:n,width,height,tileSize:w.tileSize,items:w.items,tiles:Array.from({length:height},(_,z)=>Array.from({length:width},(_,x)=>z===0||z===height-1||x===0||x===width-1?"#":x===3&&z>=2&&z<=3*n+1&&z%3===0?"#":".").join("")),spawn:{x:Math.floor(width/2),y:2},portals:[],objects:[],buildings:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},enemySpawns:[],enemies:[],regions:[{name:a.stationName,startY:0,endY:height}]};}
function carriage(w,terminal=false){const {width,height}=COACH_SIZE;return {id:ID,name:"Starlight Passenger Express",railCar:true,terminalCar:terminal,width,height,tileSize:w.tileSize,items:w.items,tiles:Array.from({length:height},(_,z)=>Array.from({length:width},(_,x)=>z<=0||z>=height-1||x===0||x===width-1?"#":".").join("")),spawn:{x:2,y:3},portals:[],objects:[],buildings:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},enemySpawns:[],enemies:[],regions:[{name:"Passenger Express",startY:0,endY:height}],visualTile(x,z){
 const end=z<=0?-1:z>=this.height-1?1:0;
 return end&&Math.abs(x+.5-this.width/2)<1&&coachNeighborIndex(this,end)!==null?".":this.tiles[z]?.[x];
}};}
export function railSavePosition(g){return g.railRide?.origin??g.railStationReturn??null;}
 const facings=new Set(["up","down","left","right"]);
 export function captureRailRide(g){
  const r=g.railRide,p=g.player;
  if(!r?.terminal||p?.mapId!==ID||!Number.isInteger(r.fleetIndex)||!TERMINAL_ONE.stationIds.includes(r.from)||!TERMINAL_ONE.stationIds.includes(r.to?.stationId))return null;
  const pending=Number.isFinite(r.ticketCheckAt);
  if(pending&&!terminalTicketValid(g,{stationId:r.from},r.to))return null;
  // A sitting player saves the clear approach next to their seat, not the
  // middle of its hitbox. Exterior position remains the legacy-safe fallback.
  const q=p.chairSeat?.origin??p;
  return {route:"route-1",fleetIndex:r.fleetIndex,from:r.from,to:r.to.stationId,walkOn:!!r.walkOn,
   carIndex:r.carIndex??1,timetable:ACTIVE_TERMINAL.mode??"regular",boardingSlot:r.boardingSlot,...(pending?{pendingDeparture:true}:{}),coachWidth:g.scene.width,x:Math.round(q.x*100)/100,z:Math.round(q.y*100)/100,facing:facings.has(q.facing)?q.facing:"down"};
 }
 export function captureRailTravel(g,features){
  const ticket=terminalTicketSnapshot(g.terminalOneTicket),ride=captureRailRide(g);
  // Firestore preserves existing feature keys. Clearing a ticket or ride must
  // write a null value, not delete the field from a signed-in save.
  features.routeOneTicket=ticket;
  features.routeOneRide=ride;
 }
 export function restoreRailTravel(g,features){
  g.terminalOneTicket=terminalTicketSnapshot(features?.routeOneTicket);
  return restoreRailRide(g,features?.routeOneRide);
 }
 export function restoreRailRide(g,raw){
  const w=g.world,p=g.player,stops=w?.terminalOne?.stops;
  if(!p||!w)return false;
  g.railRide=null;g.railStationReturn=null;p.railSeated=false;p.chairSeat=null;
  delete w.interiors[ID];
  if(g.renderer)g.renderer.railCameraLock=false;
  if(!raw||raw.route!=="route-1"||!Number.isInteger(raw.fleetIndex)||raw.fleetIndex<0||raw.fleetIndex>=terminalFleetSize()||!stops||p.stats.health<=0)return false;
  const from=stops.get(raw.from),to=stops.get(raw.to),at=clock(g);
  if(!from||!to||!Number.isFinite(at))return false;
  const pose=terminalOnePose(w,at,raw.fleetIndex),exit=landing(g,to);
  let origin=landing(g,from),ticketCheckAt;
  if(!pose||!exit)return false;
  if(raw.pendingDeparture===true){
   if(!Number.isFinite(raw.boardingSlot)||raw.boardingSlot>at||!terminalTicketValid(g,from,to))return false;
   const former=raw.timetable==="test"?TERMINAL_PREVIEW:TERMINAL_ONE;
   let sample=raw.boardingSlot+.125,boarding=terminalOnePose(w,sample,raw.fleetIndex,former);
   // Central’s former service boarded two minutes earlier, before making the loop.
   if(former===TERMINAL_ONE&&from.stationId==="willowfin-central"&&!boarding?.waiting){sample+=2;boarding=terminalOnePose(w,sample,raw.fleetIndex,former);}
   if(!boarding?.waiting||boarding.station!==from||Math.abs(boarding.schedule.slotStart-(sample-.125))>1e-6)return false;
   const departure=sample+boarding.remaining;
   if(at+1e-7>=departure){consumeTerminalTicket(g,from,to);}
   else{
    if(former!==ACTIVE_TERMINAL)return false;
    ticketCheckAt=departure;
    if(raw.walkOn===true){const door=terminalWalkDoors(w,boarding.x,boarding.z,sample).find(d=>d.train.id===boarding.id&&d.car===1);if(door)origin=doorLanding(g,door)??origin;}
   }
  }
  if(!origin)return false;
  const room=carriage(w,true),t=w.tileSize;
  room.name="Route 1 · Starlight Express";room.railPosition=pose;room.railCarIndex=[0,1,2].includes(raw.carIndex)?raw.carIndex:1;w.interiors[ID]=room;
  const oldWidth=raw.coachWidth===COACH_SIZE.width?COACH_SIZE.width:6,x=raw.x+(room.width-oldWidth)*t/2;
  const valid=[x,raw.z].every(Number.isFinite)&&canOccupy(room,x,raw.z,p.radius??11);
  const facing=valid&&facings.has(raw.facing)?raw.facing:"down",camera=g.renderer?.mode;
  Object.assign(p,{mapId:ID,x:valid?x:room.width/2*t,y:valid?raw.z:COACH.doorZ*t,facing,weaponSheathed:true,stationTunnel:false,moving:false,jumpHeight:0});
  g.railRide={terminal:true,from:from.stationId,fleetIndex:raw.fleetIndex,carIndex:room.railCarIndex,origin,exit,to,walkOn:raw.walkOn===true,
   boardingSlot:Number.isFinite(raw.boardingSlot)&&raw.boardingSlot<=at?raw.boardingSlot:at,camera,seated:false,boardedAt:at,circuitAt:null,...(Number.isFinite(ticketCheckAt)?{ticketCheckAt}:{})};
  clearBoardingMotion(g);
  w.terminalOneClock=w.terminalOneNow=at;
  g.renderer?.setMode?.("first");if(g.renderer){g.renderer.railCameraLock=true;g.renderer.yaw={up:0,right:Math.PI/2,down:Math.PI,left:-Math.PI/2}[facing];}
  g.location.textContent=room.name;
  return true;
 }
function clearBoardingMotion(g){
 g.railImpactFrame=null;
 Object.assign(g.player,{chairSeat:null,sprinting:false,moving:false,railSeated:false,jumpHeight:0,jumpActive:false,jumpVelocity:0,swimY:null,climbY:null,sliding:false,recoveryRoute:null,recoveryAnchor:null,recoveryProgress:null,needsRecovery:false,terrainHazard:false,landingImpact:null,stationTunnel:false});
}
export function boardTerminal(g,from,to,close,fleetIndex=null,walkOrigin=null){
 const ids=TERMINAL_ONE.stationIds,heading=Math.sign(ids.indexOf(to.stationId)-ids.indexOf(from.stationId));
 const boardedAt=clock(g),pose=terminalOneFleet(g.world,boardedAt).find(train=>train.waiting&&train.station===from&&train.schedule.direction===heading&&(fleetIndex==null||fleetIndex===train.fleetIndex));
 const origin=walkOrigin??landing(g,from),exit=landing(g,to);
 const hasTicket=terminalTicketValid(g,from,to);
 if(!walkOrigin&&(!terminalPlatformNear(g,from)||!hasTicket)||!pose?.waiting||pose.station!==from||!origin||!exit||(ids.indexOf(to.stationId)-ids.indexOf(from.stationId))*pose.schedule.direction<=0||g.combat.hostile()||g.player.mount||g.player.jumpActive)return false;
 close();g.combat.stop();g.workQueue.cancel("");if(!walkOrigin)g.clearKeys();
 const room=carriage(g.world,true);
 room.name="Route 1 · Starlight Express";room.railPosition=pose;room.railCarIndex=walkOrigin?.carIndex??1;g.world.interiors[ID]=room;
 const camera=g.renderer?.mode,worldYaw=g.renderer?.yaw??0,worldPitch=g.renderer?.pitch??0;
 g.renderer?.setMode?.("first");if(g.renderer)g.renderer.railCameraLock=true;
 g.railRide={terminal:true,from:from.stationId,walkOn:!!walkOrigin,boardingSlot:pose.schedule.slotStart,carIndex:room.railCarIndex,fleetIndex:pose.fleetIndex,origin,exit,to,camera,seated:false,boardedAt,circuitAt:pose.schedule.slotStart+ACTIVE_TERMINAL.cycle,circuitLast:boardedAt,ticketCheckAt:boardedAt+pose.remaining};
 g.railStationReturn=null;
 const entrySide=walkOrigin?.entrySide??0,car=terminalExpressCarAt(pose,room.railCarIndex),axes=car&&Math.hypot(car.dx,car.dz);
 let yaw=Math.PI;
 if(walkOrigin&&axes){const vx=Math.sin(worldYaw),vz=-Math.cos(worldYaw);yaw=Math.atan2((-car.dz*vx+car.dx*vz)/axes,(car.dx*vx+car.dz*vz)/axes);}
 if(g.renderer){g.renderer.yaw=yaw;g.renderer.pitch=walkOrigin?worldPitch:0;}
 const inset=COACH.wall+COACH.wallDepth/2+(g.player.radius??11)/room.tileSize+.12;
 const spawn=walkOrigin?.entry?.x??(entrySide===0?room.width/2:entrySide<0?inset:room.width-inset),spawnZ=walkOrigin?.entry?.z??COACH.doorZ;
 const facing=["up","right","down","left"][(Math.round(yaw/(Math.PI/2))+4)%4];
 Object.assign(g.player,{mapId:ID,x:spawn*room.tileSize,y:spawnZ*room.tileSize,facing,weaponSheathed:true,moving:false,jumpHeight:0,railSeated:false});
 g.location.textContent=room.name;g.notify(!hasTicket?"Rail guard: You can look around, but you’ll need a Route 1 ticket to ride. Get one at the "+(from.stationId==="willowfin-central"?"ticket counter":"Rail Dispatch kiosk")+" before we leave.":walkOrigin?"Rail guard: Your ticket will be collected at departure. Get off at any stop.":"Boarded for "+to.stationName+". Look out either window.",!hasTicket);
 clearBoardingMotion(g);void g.saves?.save();return true;
}
function doorLanding(g,d){
  const t=g.world.tileSize,p=g.player;
  for(const distance of [1.32,1.54,1.78]){
   const q=d.ground(distance),x=q.x*t,y=q.z*t;
   if(canOccupy(g.world,x,y,p.radius??11,{terrainSlopes:true,railArrival:d.station.stationId===BOARDWALK_RAIL_STATION}))return {x,y,mapId:"outside",facing:d.nx>.5?"right":d.nx<-.5?"left":d.nz>.5?"down":"up"};
  }
  return null;
 }
 function tryWalkBetweenCoaches(g,oldY){
  const room=g.scene,p=g.player,ride=g.railRide;
  if(!ride?.terminal||p?.mapId!==ID||!room?.terminalCar||p.chairSeat||p.climb||p.mount||g.dying||g.doorTravel)return false;
  const t=room.tileSize,z=p.y/t,oldZ=oldY/t;
  const direction=z<=0&&z<oldZ?-1:z>=room.height&&z>oldZ?1:0;
  if(!direction)return false;
  const next=coachNeighborIndex(room,direction),radius=(p.radius??11)/t;
  if(next===null||coachBlocked(room,p.x/t,z,radius))return false;
  const delta=-direction*room.height*t;
  room.railCarIndex=ride.carIndex=next;
  // Translate only the local origin. Keep walking, facing and the exact
  // fraction of a step across the joint, without a scene or camera reset.
  p.y+=delta;p.motionY=p.y;
  if(p.jumpActive)p.jumpSafe={x:p.x,y:p.y};
  void g.saves?.save?.();
  return true;
 }
 export function tryWalkOnTrain(g,oldX,oldY){
  const w=g.world,p=g.player;
  if(g.scene?.terminalCar)return tryWalkBetweenCoaches(g,oldY);
  if(!w?.terminalOne||!p||g.scene!==w||p.mapId!=="outside"||g.railRide||g.doorTravel||p.climb||p.swimY!=null||p.testFlight||p.devFlying||p.devEditing||g.dying||p.stationTunnel)return false;
  const t=w.tileSize,now=clock(g),x=p.x/t,z=p.y/t,r=(p.radius??11)/t,moved=p.x!==oldX||p.y!==oldY;
  if(moved&&!p.jumpActive&&!p.mount&&!g.paused?.()&&!g.combat.hostile()){
   const doors=terminalWalkDoors(w,x,z,now),door=doors.find(d=>crossesTrainDoor(d,oldX/t,oldY/t,x,z,r));
   if(door){
    const {station,train}=door,ids=TERMINAL_ONE.stationIds,next=w.terminalOne.stops.get(ids[ids.indexOf(station.stationId)+train.schedule.direction]);
    const safe=doorLanding(g,door);
    const car=terminalExpressCarAt(train,door.car),entrySide=Math.sign(-car.dz*door.nx+car.dx*door.nz)||1;
    if(next&&safe&&boardTerminal(g,station,next,()=>{},train.fleetIndex,{...safe,carIndex:door.car,entrySide,entry:railVestibulePoint(door,x,z,r)}))return true;
   }
   // Clear only the open doorway corridor. The former hull collision stopped
   // players a full body radius before their feet reached the sill.
   if(doors.some(d=>railDoorDepth(d,x,z)>BOARD_EDGE-.035&&withinRailDoor(d,x,z,r)))return false;
  }
  if(!moved&&!p.jumpActive&&terminalWalkDoors(w,x,z,now).some(d=>railDoorDepth(d,x,z)>BOARD_EDGE-.035&&withinRailDoor(d,x,z,r)))return false;
  if(![...w.terminalOne.stops.values()].some(a=>Math.abs(a.x+.5-x)<12&&Math.abs(a.y+.5-z)<12))return false;
  const foot=walkHeight(w,x,z)+(p.jumpHeight??0),hit=stoppedTrainContact(w,x,z,r,now,foot);
  if(!hit)return false;
  const wasSafe=moved&&!stoppedTrainContact(w,oldX/t,oldY/t,r,now,walkHeight(w,oldX/t,oldY/t))&&canOccupy(w,oldX,oldY,p.radius??11,{terrainSlopes:true});
  if(wasSafe){p.x=oldX;p.y=oldY;}
  else{
   // An older save may already be inside the exterior mesh. Recover to the
   // platform, not between the cars or onto the neighboring track.
   const sideSign=hit.station.stationId==="willowfin-central"?(hit.nz>=0?1:-1):Math.sign(hit.side)||1;
   const safe=doorLanding(g,{station:hit.station,nx:hit.nx*sideSign,nz:hit.nz*sideSign,ground:d=>({x:hit.x+hit.nx*sideSign*d,z:hit.z+hit.nz*sideSign*d})})??landing(g,hit.station);
   if(!safe)return false;
   Object.assign(p,safe);
  }
  p.motionX=p.x;p.motionY=p.y;p.moving=p.sprinting=false;g.railImpactFrame=null;
  return false;
 }
 export function walkOnHint(g){
  const w=g.world,p=g.player;if(!w?.terminalOne||g.scene!==w||!p||g.railRide)return false;
  const t=w.tileSize,x=p.x/t,z=p.y/t;
  return terminalWalkDoors(w,x,z).some(d=>{const a=(x-d.x)*d.nx+(z-d.z)*d.nz,b=(x-d.x)*d.fx+(z-d.z)*d.fz;return a>.82&&a<2.3&&Math.abs(b)<1.35;});
 }
 export function openTerminalBoard(g,from){
 if(g.terminalBoardOpen||g.combat.hostile()||g.player.mount||g.player.jumpActive)return;
 g.clearKeys();g.desktopMouse?.release();g.terminalBoardOpen=true;
 const dialog=document.createElement("dialog");
 dialog.className="terminal-departures";
 dialog.style.cssText="max-width:min(30rem,90vw);background:#162b38;color:#fff3df;border:1px solid #c6a46a;border-radius:12px;padding:20px";
 const heading=document.createElement("h2");heading.textContent=from.stationName+" · Departures";
 const note=document.createElement("p");note.textContent=RAIL_PREVIEW_ENABLED?terminalRailTiming:from.stationId==="willowfin-central"?(terminalPlatformNear(g,from)?(g.terminalOneTicket?"Wait here for your train.":"Get a free Route 1 ticket from the counter before boarding."):"Get a free Route 1 ticket at the counter, then board from Platform 1."):terminalRailTiming;
 const arrival=document.createElement("p"),schedule=document.createElement("ol"),actions=document.createElement("div"),cancel=document.createElement("button");cancel.type="button";cancel.textContent="Close departures";
 dialog.append(heading,note,arrival,schedule,actions,cancel);
 let timer,key="",boardKey="";
 const close=()=>{clearInterval(timer);g.terminalBoardOpen=false;dialog.remove();g.clearKeys();g.canvas?.focus?.();};
 cancel.onclick=close;dialog.addEventListener("cancel",e=>{e.preventDefault();close();});dialog.addEventListener("close",close,{once:true});
 function refresh(){
  if(!g.active||g.scene!==g.world&& !g.scene?.railStation){close();return;}
  const ids=TERMINAL_ONE.stationIds,now=clock(g);
  const here=terminalOneFleet(g.world,now).filter(p=>p.waiting&&p.station===from);
  const nextArrival=fleetNextArrival(from.stationId,now);
  const message=here.length?here.map(p=>"Platform "+p.schedule.track+" boarding until "+terminalLocalTime(now+p.remaining)).join(" · "):nextArrival!=null?"Next arrival: "+terminalLocalTime(nextArrival)+".":"";
  if(arrival.textContent!==message)arrival.textContent=message;
  const rows=terminalOneDepartures(from.stationId,now,4),k=rows.map(r=>r.minute+":"+r.track).join(",");
  if(k!==key){key=k;schedule.replaceChildren(...rows.map(d=>{const el=document.createElement("li"),dest=g.world.terminalOne.stops.get(d.destination);el.textContent=terminalLocalTime(d.minute)+" · Platform "+d.track+" · "+dest.stationName;return el;}));}
  const options=terminalPlatformNear(g,from)?here.flatMap(pose=>ids.filter((id,i)=>(i-ids.indexOf(from.stationId))*pose.schedule.direction>0&&terminalTicketValid(g,from,id)).map(id=>({id,pose}))):[];
  const next=options.map(({id,pose})=>id+":"+pose.fleetIndex).join();
  if(next!==boardKey){boardKey=next;actions.replaceChildren(...options.map(({id,pose})=>{
   const stop=g.world.terminalOne.stops.get(id),b=document.createElement("button");b.type="button";b.textContent="Board for "+stop.stationName+" · Platform "+pose.schedule.track;b.onclick=()=>{if(!boardTerminal(g,from,stop,close,pose.fleetIndex))refresh();};return b;
  }));}
 }
 document.body.append(dialog);dialog.showModal();refresh();timer=setInterval(refresh,250);
}
export function openRailStation(g,from){
 if(from.terminal)return openTerminalBoard(g,from);
 if(g.combat.hostile()||g.player.mount||g.player.jumpActive){g.notify("Finish fighting or dismount before boarding.");return;}
 const origin=g.railStationReturn??landing(g,from);if(!origin){g.notify("No safe station platform.");return;}
 g.clearKeys();g.desktopMouse?.release();const dialog=document.createElement("dialog");dialog.style.cssText="max-width:min(460px,90vw);background:#17293b;color:white;border:1px solid #8ecedc;border-radius:12px;padding:20px";
 const title=document.createElement("h2");title.textContent=from.stationName+" · Departures";const list=document.createElement("div");dialog.append(title,list);
 let timer;const close=()=>{clearInterval(timer);dialog.close();dialog.remove();};
 const refresh=()=>{const now=Date.now()/1000,options=departures(g.world,from,now,a=>allowed(g,a));list.replaceChildren();if(!options.length)list.textContent="No scheduled services. Configure a route in Dev Mode.";
 for(const o of options){const b=document.createElement("button");b.style.cssText="display:block;width:100%;margin:8px 0;padding:12px";const leg=o.train.legs[o.legIndex],a=leg.path[0],next=leg.path[1],direction=next.x>a.x?"East":next.x<a.x?"West":next.y>a.y?"South":"North";b.textContent=o.to.stationName+" · "+o.train.name+" · "+direction+" · "+o.fare+" coins · "+(o.boarding?"Board now":"Arrives in "+Math.ceil(o.wait)+"s");b.disabled=!o.boarding;b.onclick=()=>{const current=departures(g.world,from,Date.now()/1000,a=>allowed(g,a)).find(d=>d.train.id===o.train.id&&d.to.stationId===o.to.stationId&&d.boarding),exit=landing(g,o.to);if(!current||!exit||(!g.scene.railStation&&g.scene!==g.world)||g.combat.hostile()){refresh();return;}if(o.fare&&!g.inventory.exchange([{id:"coin",quantity:o.fare}],[])){g.notify("Not enough Village Coins.");return;}close();g.combat.stop();g.workQueue.cancel("");g.clearKeys();const room=carriage(g.world);g.world.interiors[ID]=room;g.railRide={...current,origin,exit,seated:false,boardedAt:Date.now()/1000};g.railStationReturn=null;g.player.mapId=ID;g.player.x=2.5*room.tileSize;g.player.y=3.5*room.tileSize;g.player.weaponSheathed=true;g.player.jumpHeight=0;g.player.moving=false;g.location.textContent=room.name;g.notify("Boarded for "+o.to.stationName+". Interact near a seat to sit.");void g.saves?.save();};list.append(b);}};
 const cancel=document.createElement("button");cancel.textContent="Leave departures";cancel.onclick=close;dialog.append(cancel);dialog.addEventListener("cancel",e=>{e.preventDefault();close();});document.body.append(dialog);dialog.showModal();refresh();timer=setInterval(refresh,500);
}
 function leaveTicketPreview(g,r,message){
  const p=g.player;
  Object.assign(p,r.origin,{chairSeat:null,railSeated:false,moving:false,sprinting:false,jumpHeight:0,jumpActive:false,stationTunnel:false,needsRecovery:false,recoveryRoute:null,recoveryAnchor:null});
  clearBoardingMotion(g);
  if(g.renderer){g.renderer.railCameraLock=false;if(r.camera)g.renderer.setMode?.(r.camera);}
  g.railRide=null;delete g.world.interiors[ID];g.clearKeys();g.expedition?.update?.(g);
  g.notify(message,true);void g.saves?.save();
 }
 // Same boarding slot, same physical consist, one complete route later.
 // Reopening a save never restores achievement progress. A clock jump of ten minutes or
 // more invalidates the attempt instead of awarding a trip the player missed.
 function checkRailCircuit(g,ride,minute){
  if(!ride.terminal||!Number.isFinite(ride.circuitAt)||!Number.isFinite(minute))return;
  if(minute<ride.circuitLast||minute-ride.circuitLast>=10){ride.circuitAt=null;return;}
  ride.circuitLast=minute;
  if(minute+1e-7<ride.circuitAt)return;
  ride.circuitAt=null;
  if(RAIL_PREVIEW_ENABLED||g.saves?.testMode||g.developer?.active||g.featureState?.achievements?.unlocked?.includes("that_was_pointless"))return;
  achievementEvent(g,"routeOneCircuits");
  void g.saves?.save?.();
 }
 export function tickRail(g){
 if(!g.world)return;
 const w=g.world;
 w.terminalOneClock=w.terminalOneNow=terminalNow(g);
 const r=g.railRide;if(!r)return;if(g.player.mapId!==ID){if(r.terminal&&g.renderer){g.renderer.railCameraLock=false;if(r.camera)g.renderer.setMode?.(r.camera);}g.railRide=null;g.player.railSeated=false;return;}if(Number.isFinite(r.ticketCheckAt)&&w.terminalOneClock+1e-7>=r.ticketCheckAt){
  const from=w.terminalOne.stops.get(r.from);
  if(!terminalTicketValid(g,from,r.to)){leaveTicketPreview(g,r,"Rail guard: Route 1 departed. You were left on the platform because you didn’t have a ticket.");return;}
  consumeTerminalTicket(g,from,r.to);delete r.ticketCheckAt;void (g.saves?.flush?.()??g.saves?.save?.());
 }
 const now=Date.now()/1000,state=r.terminal?terminalOnePose(g.world,g.world.terminalOneClock,r.fleetIndex):serviceState(r.train,now);if(!state)return;g.scene.railPosition=state;checkRailCircuit(g,r,w.terminalOneClock);
 if(r.walkOn&&state.waiting&&state.station&&state.schedule.slotStart!==r.boardingSlot){
  const doors=terminalWalkDoors(w,state.x,state.z,w.terminalOneClock).filter(d=>d.train.id===state.id),door=doors.find(d=>d.car===r.carIndex)??doors.find(d=>d.car===1)??doors[0];
  const exit=door&&doorLanding(g,door);
  if(exit){r.exit=exit;r.to=state.station;}
  else if(!r.arrived)return;
 }
 const at=state.waiting&&state.station?.stationId===r.to.stationId&&(!r.walkOn||state.schedule.slotStart!==r.boardingSlot&&state.schedule.turnback!=="turning");if(at&&!r.arrived){r.arrived=true;g.notify("Arrived at "+r.to.stationName+". Interact to leave the train.");}else if(!at&&r.arrived){r.arrived=false;g.notify("Train departed. Remain aboard until the next stop at your destination.");}}
export function interactRail(g){const r=g.railRide;if(r&&g.player.mapId===ID){if(Number.isFinite(r.ticketCheckAt)&&Math.abs(g.player.y/g.world.tileSize-COACH.doorZ)<.85){leaveTicketPreview(g,r,terminalTicketValid(g,{stationId:r.from},r.to)?"You stepped off before departure. Your ticket is still valid.":"Get a free Route 1 ticket before departure.");return true;}if(r.arrived){g.player.boardwalkRailVisit=r.terminal&&r.to.stationId===BOARDWALK_RAIL_STATION;Object.assign(g.player,r.exit,{moving:false,jumpHeight:0,recoveryRoute:null,recoveryAnchor:null});if(r.terminal&&g.renderer){g.renderer.railCameraLock=false;if(r.camera)g.renderer.setMode?.(r.camera);}g.railRide=null;g.player.railSeated=false;g.clearKeys();g.expedition.update(g);g.notify("Arrived at "+r.to.stationName);void g.saves?.save();return true;}if(!sitOnChair(g))g.notify("Move beside a seat to sit.");return true;}if(g.scene.railStation){const a=stations(g.world).find(s=>s.stationId===g.scene.stationId);if(!a)return false;if(g.player.y/g.scene.tileSize<2.2&&g.railStationReturn){Object.assign(g.player,g.railStationReturn,{moving:false,jumpHeight:0});g.railStationReturn=null;g.clearKeys();g.expedition.update(g);return true;}openRailStation(g,a);return true;}const s=nearbyStation(g);if(s){if(s.terminal){if(!interactStationService(g,s))openTerminalBoard(g,s);return true;}if(g.combat.hostile()||g.player.mount||g.player.jumpActive)return true;const origin=landing(g,s);if(!origin){g.notify("No safe station entrance.");return true;}const room=stationInterior(g.world,s);g.world.interiors[room.id]=room;g.railStationReturn=origin;g.player.mapId=room.id;g.player.x=(room.spawn.x+.5)*room.tileSize;g.player.y=(room.spawn.y+.5)*room.tileSize;g.player.moving=false;g.player.weaponSheathed=true;g.clearKeys();g.notify("Welcome to "+s.stationName+". Interact in the concourse for departures; near the entrance to exit.");return true;}return false;}
