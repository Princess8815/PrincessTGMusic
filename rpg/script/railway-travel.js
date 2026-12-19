import {stationRoomAt} from "./terminal-public-layout.js";
import {consumeTerminalTicket,interactStationService,terminalPlatformNear,terminalTicketValid,terminalNow,terminalLocalTime} from "./terminal-one-services.js?v=dispatch-1";
import {formatTime} from "./calendar.js";
import {TERMINAL_ONE,terminalOneDepartures,readRailDispatch,railServiceMinute,railWallMinute,nextTerminalArrival} from "./terminal-one-schedule.js?v=dispatch-1";
import {terminalOnePose} from "./terminal-one-route.js?v=dispatch-1";
import {stations} from "./railway.js";
import {departures,serviceState,liveTrains} from "./railway-service.js?v=dispatch-1";
import {canOccupy} from "./world.js";
const ID="rail-passenger";
const clock=g=>railServiceMinute(terminalNow(g),g.world.terminalOneDispatch);
const allowed=(g,a)=>{const area=g.world.areaAt?.(a.x,a.y);return !!area&&(!area.memberOnly||g.player.paidMembership);};
export function nearbyStation(g){
 if(!g.world||!g.player||g.scene!==g.world)return null;
 const p=g.player,t=g.world.tileSize;
 const delta=a=>[p.x/t-a.x-.5,p.y/t-a.y-.5],distance=a=>Math.hypot(...delta(a));
 const near=a=>{
  const [x,z]=delta(a),[across,along]=a.rotation===1?[z,x]:[x,z];
  return distance(a)<2.5||a.stationId==="willowfin-central"&&!!stationRoomAt(across,-along,.1)||a.terminal&&across>2.8&&across<8.4&&Math.abs(along)<4.6;
 };
 return stations(g.world).filter(a=>allowed(g,a)&&near(a)).sort((a,b)=>distance(a)-distance(b))[0]??null;
}
function landing(g,a){const w=g.world,t=w.tileSize;for(let r=1;r<=3;r++)for(const [dx,dy] of [...(a.terminal?[a.rotation===1?[0,1]:[1,0]]:[]),[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=a.x+dx*r,y=a.y+dy*r;if(!allowed(g,{x,y}))continue;const px=(x+.5)*t,py=(y+.5)*t;if(canOccupy(w,px,py,g.player.radius,{terrainSlopes:true}))return {x:px,y:py,mapId:"outside",facing:"down"};}return null;}
export function stationInterior(w,a){const n=a.stationSize??2,width=8+n*2,height=8+n*3;return {id:"rail-station-"+a.stationId,name:a.stationName,railStation:true,stationId:a.stationId,stationSize:n,width,height,tileSize:w.tileSize,items:w.items,tiles:Array.from({length:height},(_,z)=>Array.from({length:width},(_,x)=>z===0||z===height-1||x===0||x===width-1?"#":x===3&&z>=2&&z<=3*n+1&&z%3===0?"#":".").join("")),spawn:{x:Math.floor(width/2),y:2},portals:[],objects:[],buildings:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},enemySpawns:[],enemies:[],regions:[{name:a.stationName,startY:0,endY:height}]};}
function carriage(w,terminal=false){const width=6,height=23;return {id:ID,name:"Starlight Passenger Express",railCar:true,terminalCar:terminal,width,height,tileSize:w.tileSize,items:w.items,tiles:Array.from({length:height},(_,z)=>Array.from({length:width},(_,x)=>z<=0||z>=height-1||x===0||x===width-1||((x===1||x===width-2)&&z%3===1)?"#":".").join("")),spawn:{x:2,y:3},portals:[],objects:[],buildings:[],trees:new Map(),rocks:new Map(),treeByTile:{},rockByTile:{},enemySpawns:[],enemies:[],regions:[{name:"Passenger Express",startY:0,endY:height}]};}
export function railSavePosition(g){return g.railRide?.origin??g.railStationReturn??null;}
export function boardTerminal(g,from,to,close){
 const pose=terminalOnePose(g.world,clock(g)),origin=landing(g,from),exit=landing(g,to);
 const ids=TERMINAL_ONE.stationIds;
 if(!terminalPlatformNear(g,from)||!terminalTicketValid(g,from,to)||!pose?.waiting||pose.station!==from||!origin||!exit||(ids.indexOf(to.stationId)-ids.indexOf(from.stationId))*pose.schedule.direction<=0||g.combat.hostile()||g.player.mount||g.player.jumpActive)return false;
 close();consumeTerminalTicket(g,from,to);g.combat.stop();g.workQueue.cancel("");g.clearKeys();
 const room=carriage(g.world,true);
 room.name="Starlight Express · Terminal 1";room.railPosition=pose;g.world.interiors[ID]=room;
 const camera=g.renderer?.mode;
 g.renderer?.setMode?.("first");if(g.renderer)g.renderer.railCameraLock=true;
 g.railRide={terminal:true,origin,exit,to,camera,seated:false,boardedAt:clock(g)};
 g.railStationReturn=null;
 Object.assign(g.player,{mapId:ID,x:2.5*room.tileSize,y:3.5*room.tileSize,weaponSheathed:true,moving:false,jumpHeight:0,railSeated:false});
 g.location.textContent=room.name;g.notify("Boarded for "+to.stationName+". Look out either window.");
 void g.saves?.save();return true;
}
export function openTerminalBoard(g,from){
 if(g.terminalBoardOpen||g.combat.hostile()||g.player.mount||g.player.jumpActive)return;
 g.clearKeys();g.desktopMouse?.release();g.terminalBoardOpen=true;
 const dialog=document.createElement("dialog");
 dialog.className="terminal-departures";
 dialog.style.cssText="max-width:min(30rem,90vw);background:#162b38;color:#fff3df;border:1px solid #c6a46a;border-radius:12px;padding:20px";
 const heading=document.createElement("h2");heading.textContent=from.stationName+" · Departures";
 const note=document.createElement("p");note.textContent=from.stationId==="willowfin-central"?(terminalPlatformNear(g,from)?(g.terminalOneTicket?"Wait here for your train.":"Get a free ticket from the counter before boarding."):"Get a free ticket at the counter, then board from Platform 1."):"Terminal 1 · Starlight Express · Terminals 2–4 reserved";
 const arrival=document.createElement("p"),schedule=document.createElement("ol"),actions=document.createElement("div"),cancel=document.createElement("button");cancel.type="button";cancel.textContent="Close departures";
 dialog.append(heading,note,arrival,schedule,actions,cancel);
 let timer,key="",boardKey="";
 const close=()=>{clearInterval(timer);g.terminalBoardOpen=false;dialog.remove();g.clearKeys();g.canvas?.focus?.();};
 cancel.onclick=close;dialog.addEventListener("cancel",e=>{e.preventDefault();close();});dialog.addEventListener("close",close,{once:true});
 function refresh(){
  if(!g.active||g.scene!==g.world&& !g.scene?.railStation){close();return;}
  const ids=TERMINAL_ONE.stationIds,now=clock(g),poses=terminalOnePose(g.world,now),here=poses?.waiting&&poses.station===from;
  const plan=g.world.terminalOneDispatch,nextArrival=nextTerminalArrival(from.stationId,now);
  const message=here?"Train at the platform. Departs "+terminalLocalTime(railWallMinute(now+poses.remaining,plan))+".":nextArrival?"Next arrival: "+terminalLocalTime(railWallMinute(nextArrival.arrive,plan))+".":"";
  if(arrival.textContent!==message)arrival.textContent=message;
  const rows=terminalOneDepartures(from.stationId,now,4),k=rows.map(r=>railWallMinute(r.minute,plan)).join(",");
  if(k!==key){key=k;schedule.replaceChildren(...rows.map(d=>{const el=document.createElement("li"),dest=g.world.terminalOne.stops.get(d.destination);el.textContent=terminalLocalTime(railWallMinute(d.minute,plan))+" · "+dest.stationName;return el;}));}
  const next=here&&terminalPlatformNear(g,from)?ids.filter((id,i)=>(i-ids.indexOf(from.stationId))*poses.schedule.direction>0&&terminalTicketValid(g,from,id)):[];
  if(next.join()!==boardKey){boardKey=next.join();actions.replaceChildren(...next.map(id=>{
   const stop=g.world.terminalOne.stops.get(id),b=document.createElement("button");b.type="button";b.textContent="Board for "+stop.stationName;b.onclick=()=>{if(!boardTerminal(g,from,stop,close))refresh();};return b;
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
export function tickRail(g){
 if(!g.world)return;
 const w=g.world,raw=g.featureState?.terminalOneDispatch;
 if(w.terminalOneDispatchSource!==raw){w.terminalOneDispatchSource=raw;w.terminalOneDispatch=readRailDispatch(raw);}
 w.terminalOneNow=terminalNow(g);
 w.terminalOneClock=railServiceMinute(w.terminalOneNow,w.terminalOneDispatch);
 const r=g.railRide;if(!r)return;if(g.player.mapId!==ID){if(r.terminal&&g.renderer){g.renderer.railCameraLock=false;if(r.camera)g.renderer.setMode?.(r.camera);}g.railRide=null;g.player.railSeated=false;return;}const now=Date.now()/1000,state=r.terminal?terminalOnePose(g.world,g.world.terminalOneClock):serviceState(r.train,now);if(!state)return;g.scene.railPosition=state;
 const at=state.waiting&&state.station?.stationId===r.to.stationId;if(at&&!r.arrived){r.arrived=true;g.notify("Arrived at "+r.to.stationName+". Interact to leave the train.");}else if(!at&&r.arrived){r.arrived=false;g.notify("Train departed. Remain aboard until the next stop at your destination.");}}
export function interactRail(g){const r=g.railRide;if(r&&g.player.mapId===ID){if(r.arrived){Object.assign(g.player,r.exit,{moving:false,jumpHeight:0,recoveryRoute:null,recoveryAnchor:null});if(r.terminal&&g.renderer){g.renderer.railCameraLock=false;if(r.camera)g.renderer.setMode?.(r.camera);}g.railRide=null;g.player.railSeated=false;g.clearKeys();g.expedition.update(g);g.notify("Arrived at "+r.to.stationName);void g.saves?.save();return true;}const x=g.player.x/g.scene.tileSize,z=g.player.y/g.scene.tileSize;if(!r.seated&&Math.min(Math.abs(x-1.65),Math.abs(x-(g.scene.width-1.65)))>1){g.notify("Move beside a seat to sit.");return true;}r.seated=!r.seated;g.player.railSeated=r.seated;g.clearKeys();g.notify(r.seated?"Seated · interact to stand":"Standing");return true;}if(g.scene.railStation){const a=stations(g.world).find(s=>s.stationId===g.scene.stationId);if(!a)return false;if(g.player.y/g.scene.tileSize<2.2&&g.railStationReturn){Object.assign(g.player,g.railStationReturn,{moving:false,jumpHeight:0});g.railStationReturn=null;g.clearKeys();g.expedition.update(g);return true;}openRailStation(g,a);return true;}const s=nearbyStation(g);if(s){if(s.terminal){if(!interactStationService(g,s))openTerminalBoard(g,s);return true;}if(g.combat.hostile()||g.player.mount||g.player.jumpActive)return true;const origin=landing(g,s);if(!origin){g.notify("No safe station entrance.");return true;}const room=stationInterior(g.world,s);g.world.interiors[room.id]=room;g.railStationReturn=origin;g.player.mapId=room.id;g.player.x=(room.spawn.x+.5)*room.tileSize;g.player.y=(room.spawn.y+.5)*room.tileSize;g.player.moving=false;g.player.weaponSheathed=true;g.clearKeys();g.notify("Welcome to "+s.stationName+". Interact in the concourse for departures; near the entrance to exit.");return true;}return false;}
