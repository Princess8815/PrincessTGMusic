import {canCharacterFastTravel} from "./character-modes.js";
import {canOccupy} from "./world.js?v=reward-art-1-catalog-art-2-pc-art-3-rail-pass-1-clear-aisle-1-station-approach-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-coach-display-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1-midway-in-world-1-boardwalk-gardens-1-law-garden-1-whole-park-1-ride-queues-1";
import {WESTWOOD_LINK as L,BOARDWALK_WALK} from "./terminal-public-layout.js?v=extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {RAIL_PREVIEW_ENABLED} from "./terminal-rail-preview.js?v=forecourt-1-extra-trains-1";
import {formatTime} from "./calendar.js";
import {centralCivilMinute,worldTimestamp} from "./central-world-clock.js";
import {TERMINAL_ONE,ACTIVE_TERMINAL,terminalOneDepartures,terminalFleetAt,fleetNextArrival} from "./terminal-one-schedule.js?v=fleet-1-east-loop-1-extra-trains-1-all-coach-doors-1";
const CENTRAL="willowfin-central";
export const terminalNow=g=>g.terminalClockSource?.()??worldTimestamp()/60000;
export const terminalLocalTime=minute=>formatTime(((centralCivilMinute(minute*60000)%1440)+1440)%1440)+" CT";
export const terminalRailTiming=RAIL_PREVIEW_ENABLED?"Test timetable: a train every minute at normal speed. Stops are shorter.":"Trains run every 10 minutes in each direction.";
export function nextLocalArrivalTime(value,now){
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)||!Number.isFinite(now))return NaN;
 const [h,m]=value.split(":").map(Number),want=h*60+m;
 for(let minute=Math.ceil(now);minute<=now+240;minute++)if(((centralCivilMinute(minute*60000)%1440)+1440)%1440===want)return minute;
 return NaN;
}
const LABELS={"willowfin-central":"Willowfin Central","terminal-one-intermediate":"Westwood","starlight-boardwalk":"Starlight Boardwalk","terminal-one-coast":"Saltglass Bay"};
export const TERMINAL_DESKS=Object.freeze([
 {id:"guide",name:"Station guide",u:13.58,v:.96,useU:12.55,useV:.96},
 {id:"tickets",name:"Ticket counter",u:4.08,v:4.55,useU:5.36,useV:4.55},
 {id:"snacks",name:"Reefside Refreshments",u:18.75,v:5.0,useU:17.62,useV:5.0},
 {id:"farm",name:"Willowfin Farm Stand",u:18.75,v:14.6,useU:17.62,useV:14.6}
].map(Object.freeze));
export const TERMINAL_SNACKS=Object.freeze([{id:"berry",price:2},{id:"cooked_shrimp",price:4},{id:"carrot",price:3,desk:"farm"}].map(Object.freeze));
const stationName=(w,id)=>w.terminalOne?.stops.get(id)?.stationName??LABELS[id]??id;
export const TERMINAL_ROUTES=Object.freeze([
 Object.freeze({id:"route-1",number:1,name:"Route 1",fare:0,stops:TERMINAL_ONE.stationIds}),
]);
const blocked=g=>g.saves?.blocked||g.saves?.deathPending||g.saves?.bankPending||g.combat?.hostile?.()||g.player?.mount;
export function terminalLocal(g,stop){
 const t=g.world.tileSize,dx=g.player.x/t-stop.x-.5,dz=g.player.y/t-stop.y-.5;
 return stop.rotation===1?[dz,-dx]:[dx,dz];
}
const kiosk=stop=>stop.stationId===CENTRAL?{u:13.55,v:-3.75,useU:12.73,useV:-3.75}:(()=>{const d=stop.stationId==="starlight-boardwalk"?BOARDWALK_WALK.houseShift:0;return {u:7.32+d,v:2.12,useU:6.54+d,useV:2.12};})();
export function terminalServiceNear(g,stop){
 if(!g.player||g.scene!==g.world||!stop?.terminal)return null;
 const [u,v]=terminalLocal(g,stop),desk=kiosk(stop);
 if(Math.hypot(u-desk.useU,v-desk.useV)<1.10)return {...desk,id:"dispatch",name:"Train Dispatch Kiosk"};
 if(stop.stationId!==CENTRAL)return null;
 return TERMINAL_DESKS.find(d=>Math.hypot(u-d.useU,v-d.useV)<.95)??null;
}
const travelDesk=(g,stop)=>{
 const desk=terminalServiceNear(g,stop);
 return desk?.id==="tickets"||desk?.id==="dispatch"&&stop.stationId!==CENTRAL;
};
const stationTravelPending=new WeakSet();
export function stationFastTravelDestinations(g,from){
 const stops=g.world?.terminalOne?.stops;
 if(!canCharacterFastTravel(g)||stops?.get(from?.stationId)!==from||!from||!travelDesk(g,from))return [];
 return TERMINAL_ONE.stationIds.flatMap(id=>{
  if(id===from.stationId)return [];
  const stop=stops.get(id),area=stop&&g.world.areaAt?.(stop.x,stop.y);
  return area&&(!area.memberOnly||g.player.paidMembership)?[stop]:[];
 });
}
export function stationFastTravelArrival(g,to){
 const w=g.world,p=g.player,t=w.tileSize;
 const desk=to.stationId===CENTRAL?TERMINAL_DESKS.find(d=>d.id==="tickets"):kiosk(to);
 for(const [du,dv] of [[0,0],[-.46,0],[0,.55],[0,-.55]]){
  const u=desk.useU+du,v=desk.useV+dv,c=to.rotation===1;
  // Each booth is in the station building, not on or beside the tracks.
  const x=(to.x+.5+(c?-v:u))*t,y=(to.y+.5+(c?u:v))*t;
  const area=w.areaAt?.(Math.floor(x/t),Math.floor(y/t));
  if(area&&(!area.memberOnly||p.paidMembership)&&canOccupy(w,x,y,p.radius??11,{terrainSlopes:true,railArrival:to.stationId==="starlight-boardwalk"}))
   return {x,y,mapId:"outside",facing:c?"up":"left",boardwalkRailVisit:to.stationId==="starlight-boardwalk"};
 }
 return null;
}
export async function fastTravelFromStation(g,from,to){
 if(!canCharacterFastTravel(g))return "Traveler mode disables fast travel.";
 const p=g.player,saves=g.saves;
 if(!g.active||!p||p.mapId!=="outside"||g.scene!==g.world||blocked(g)||!saves?.flush||
    g.railRide||g.railStationReturn||g.doorTravel||g.dying||g.sleeping||g.leaving||p.climb||p.jumpActive||
    p.devEditing||g.developer?.active||stationTravelPending.has(g))
  return "Fast travel is unavailable right now.";
 if(!stationFastTravelDestinations(g,from).includes(to))return "Use a ticket booth to choose a different station.";
 const arrival=stationFastTravelArrival(g,to);
 if(!arrival)return "This station has no clear arrival point.";
 const next={...arrival,moving:false,stationTunnel:false,elevation:0,jumpHeight:0,recoveryRoute:null,recoveryAnchor:null,
  jumpSafe:null,motionX:arrival.x,motionY:arrival.y};
 const previous=Object.fromEntries(Object.keys(next).map(key=>[key,p[key]]));
 stationTravelPending.add(g);
 try{
  g.clearKeys?.();g.workQueue?.cancel?.("");g.combat?.stop?.();
  Object.assign(p,next);g.expedition?.update?.(g);
  let saved=false;
  try{saved=await saves.flush();}catch{}
  if(!saved){
   Object.assign(p,previous);g.expedition?.update?.(g);
   return "Fast travel could not be saved. You are still at "+from.stationName+".";
  }
  g.railImpactFrame=null;g.syncContextTools?.(g.world);
  g.notify?.("Arrived at "+to.stationName+".");
  return null;
 }finally{stationTravelPending.delete(g);}
}
export function terminalPlatformNear(g,stop){
 if(stop?.stationId!==CENTRAL)return true;
 if(!g.player||g.scene!==g.world)return false;
 const [u,v]=terminalLocal(g,stop);
 return u>=.90&&u<=1.55&&Math.abs(v)<2.5;
}
export function terminalTicketSnapshot(raw){
 const route=TERMINAL_ROUTES.find(r=>r.id===raw?.route&&r.stops.includes(raw?.from));
 return route?{route:route.id,from:raw.from}:null;
}
export function issueTerminalTicket(g,from,routeId){
 const route=TERMINAL_ROUTES.find(r=>r.id===routeId&&r.stops.includes(from?.stationId));
 if(blocked(g)||!route)return false;
 if(route.fare>0&&!g.inventory?.exchange?.([{id:"coin",quantity:route.fare}],[]))return false;
 g.terminalOneTicket={from:from.stationId,route:route.id};void (g.saves?.flush?.()??g.saves?.save?.());return true;
}
export function terminalTicketValid(g,from,to,routeId="route-1"){
 const route=TERMINAL_ROUTES.find(r=>r.id===routeId),destination=typeof to==="string"?to:to?.stationId;
 if(!route?.stops.includes(from?.stationId)||!route.stops.includes(destination)||destination===from.stationId)return false;
 return g.terminalOneTicket?.from===from.stationId&&g.terminalOneTicket.route===routeId;
}
export function consumeTerminalTicket(g,from,to,routeId="route-1"){
 if(g.terminalOneTicket?.from===from?.stationId&&terminalTicketValid(g,from,to,routeId))g.terminalOneTicket=null;
}
export function buyTerminalSnack(g,id){
 const snack=TERMINAL_SNACKS.find(s=>s.id===id);
 if(blocked(g)||!snack||!g.world?.items?.[id])return false;
 const success=g.inventory?.exchange?.([{id:"coin",quantity:snack.price}],[{id,quantity:1}])===true;
 if(success)void g.saves?.save?.();return success;
}
export function terminalBoardRows(w,stop,now,count=4,platform=null){
 const rail2=stop.stationId==="terminal-one-intermediate";
 if(platform!=null&&platform!==1&&!(platform===2&&rail2))return [];
 const boarding=terminalFleetAt(now).filter(p=>p.from===stop.stationId&&p.to===stop.stationId&&p.turnback!=="turning");
 return terminalOneDepartures(stop.stationId,now,count,ACTIVE_TERMINAL,platform).map(row=>({
  time:Number.isFinite(w.terminalOneNow)?terminalLocalTime(row.minute):formatTime(row.minuteOfDay),
  destination:stationName(w,row.destination),platform:row.track,
  status:boarding.some(p=>p.track===row.track&&p.direction===row.direction&&Math.abs(row.minute-(now+p.minutesRemaining))<.001)?"BOARDING":"ON TIME",
 }));
}
export function drawStationServices(add,world,station,sign,screen){
 if(!station?.terminal)return;
 const r=station.rotation??0,c=Math.round(Math.cos(r*Math.PI/2)),s=Math.round(Math.sin(r*Math.PI/2)),base=station.height;
 const at=(u,v)=>[station.x+.5+c*u-s*v,station.y+.5+s*u+c*v];
 const box=(color,u,h,v,w,t,d,shape="box")=>{const [x,z]=at(u,v);add(shape,color,x,base+h,z,w,t,d,-r*Math.PI/2);};
 const frame=(u,v)=>({r:r-1,toWorld:(x,z)=>at(u+z,v-x)});
 const label=(text,u,h,v,w,d)=>sign?.(text,0,base+h,0,w,d,false,frame(u,v),false);
 const k=kiosk(station),baseMetal=0x28666d;
 box(0x25323d,k.u,.10,k.v,.69,.19,.86);
 box(baseMetal,k.u,.91,k.v,.58,1.61,.73);
 box(0xd4a34e,k.u-.09,1.48,k.v,.52,.57,.90);
 box(0x132631,k.u-.37,1.51,k.v,.040,.41,.64);
 box(0x82e9df,k.u-.40,1.55,k.v,.034,.25,.49,"glow-box");
 box(0x25333b,k.u-.35,1.15,k.v,.22,.10,.55);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(i===2&&j===3?0x83c8a1:0xe1d3ae,k.u-.42+(i*.035),1.207,k.v+(j-1.5)*.095,.025,.018,.056);
 box(0x172b38,k.u-.303,.83,k.v,.030,.055,.36);
 box(0x16333f,k.u-.03,2.04,k.v,.68,.37,1.28);
 box(0xf1bc59,k.u-.04,2.225,k.v,.69,.052,1.32,"glow-box");
 label("RAIL DISPATCH",k.u-.385,2.045,k.v,1.22,.28);
 const entryFrame={r,toWorld:(x,z)=>at(x+k.u,k.v-.66+z)};
 sign?.("RAIL DISPATCH",0,base+2.06,0,1.18,.28,false,entryFrame,true);
 if(station.stationId!==CENTRAL){
  const heading=station.stationId==="terminal-one-intermediate"?"PLATFORM 1: BOARDWALK / BAY   ·   FOOTBRIDGE TO PLATFORM 2":station.stationId==="terminal-one-coast"?"PLATFORM 1: WILLOWFIN   ·   TRACK 2: SERVICE":"PLATFORM 1: WILLOWFIN / SALTGLASS BAY";
  label(heading,8.34+(station.stationId==="starlight-boardwalk"?BOARDWALK_WALK.houseShift:0),2.77,0,4.05,.25);
 }
 if(station.stationId==="terminal-one-intermediate"){
  const deck=0x8e998c,timber=0x435349,rail=0x355456,end=L.end+L.deckDepth/2,n=23,step=(L.end-L.start)/n;
  box(deck,(L.near+L.far)/2,L.rise-.045,end,L.near-L.far+L.width,.13,L.deckDepth);
  for(const v of [L.end+.04,L.end+L.deckDepth-.04]){box(rail,(L.near+L.far)/2,L.rise+.72,v,L.near-L.far+L.width,.075,.055);for(let u=L.far-.50;u<L.near+.56;u+=.62)box(rail,u,L.rise+.35,v,.057,.78,.056);}
  for(const side of [L.near,L.far]){
   for(let i=0;i<n;i++){
    const v=L.start+step*(i+.5),h=L.rise*(i+.5)/n;
    box(deck,side,h-.044,v,L.width,.124,step+.006);
    box(0xbcaf83,side,h+.001,v-step*.41,L.width-.05,.012,step*.13);
    if(i%3===0)for(const e of [-1,1])box(rail,side+e*(L.width/2-.045),h+.36,v,.052,.76,.058);
    for(const e of [-1,1])box(rail,side+e*(L.width/2-.045),h+.72,v,.052,.055,step+.07);
   }
   for(const e of [-1,1])box(timber,side+e*(L.width/2-.09),L.rise/2,end,.13,L.rise,.15);
  }
  label("FOOTBRIDGE  ·  PLATFORM 2",L.near+.48,L.rise+.98,end,2.46,.24);
 }
 if(station.stationId!==CENTRAL)return;
 const wood=0x644634,cream=0xe7cda5,teal=0x356566,glass=0xa5d1d3,dark=0x23383d;
 for(const {id,u,v} of TERMINAL_DESKS){
  const face=id==="tickets"?1:-1;
  if(id==="guide"){
   // The staffed desk backs up to the lobby wall, not the front door.
   box(wood,u,.49,v,.80,.98,2.32);box(cream,u,1.01,v,.92,.13,2.42);
   box(teal,u-.407,.64,v,.076,.40,1.99);
   label("INFORMATION",u-.456,.65,v,1.86,.29);
   box(0xe5bd99,u+.51,1.51,v+.22,.49,.66,.57,"ball");
   box(0xe5bd99,u+.49,1.90,v+.22,.63,.51,.69,"ball");
   for(const d of [-1,1]){
    for(let j=0;j<3;j++)box(0xc07894,u+.64,1.83+j*.065,v+.22+d*(.31+j*.04),.13,.10,.28,"ball");
    box(dark,u+.19,1.92,v+.22+d*.148,.085,.085,.075,"ball");
   }
   box(dark,u-.04,1.16,v-.74,.35,.22,.36);continue;
  }
  const skin=id==="tickets"?0xd5a5bf:id==="farm"?0xffc59b:0xb1d5cb;
  box(skin,u-.55*face,1.40,v,.54,.80,.59,"ball");
  box(skin,u-.50*face,1.82,v,.66,.50,.70,"ball");
  for(const side of [-1,1]){
   for(let j=0;j<3;j++)box(0xb775a4,u-.66*face,1.78+j*.076,v+side*(.31+j*.035),.16,.12,.34,"ball");
   box(0x252a35,u-.19*face,1.86,v+side*.148,.085,.098,.085,"ball");
  }
  box(wood,u,.52,v,.85,1.04,1.75);box(cream,u,1.07,v,.96,.105,1.89);
  box(teal,u,2.29,v,1.17,.17,2.02);box(teal,u,2.13,v,1.04,.20,1.96);
  for(const side of [-.87,.87])box(wood,u,1.63,v+side,.77,1.15,.095);
  if(id==="tickets"){
   box(glass,u-.28,1.72,v,.045,.84,1.56);box(dark,u+.18,1.19,v-.32,.34,.15,.39);box(cream,u+.29,1.25,v-.30,.12,.026,.22);
   label("TICKETS",u+.53,2.14,v,1.62,.26);
  }else{
   for(let i=0;i<5;i++)box([0xdb9e55,0x66749b,0xbd7763][i%3],u,1.21,v+(i-2)*.25,.30,.21,.19);
   label(id==="farm"?"FARM STAND":"REEFSIDE REFRESHMENTS",u+.55*face,2.14,v,1.92,.25);
  }
 }
 box(dark,11.38,3.65,-.80,3.62,1.18,.16);
 for(const u of [10,12.76])box(dark,u,4.68,-.80,.06,1.06,.07);
 const rows=minutes=>terminalBoardRows(world,station,minutes,4);
 screen?.(station.stationId,rows,0,base+3.65,0,3.5,1.08,{r,toWorld:(x,z)=>at(11.38+x,-.90+z)},true);

}
function makeButton(label,run){
 const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=run;
 b.style.cssText="display:block;width:100%;margin:.42rem 0;padding:.65rem;background:#263f49;color:#fff3df;border:1px solid #9bafad;border-radius:.35rem";return b;
}
export function interactStationService(g,stop){
 const desk=terminalServiceNear(g,stop);
 if(!desk||typeof document==="undefined")return false;
 if(blocked(g)||document.querySelector("dialog[open]"))return true;
 const dialog=document.createElement("dialog"),h=document.createElement("h2"),p=document.createElement("p"),status=document.createElement("p");
 dialog.setAttribute("aria-label",desk.name);status.setAttribute("role","status");
 dialog.style.cssText="max-width:min(29rem,90vw);background:#162b38;color:#fff3df;border:1px solid #c6a46a;border-radius:12px;padding:20px";
 h.textContent=desk.name;dialog.append(h,p,status);
 if(desk.id==="dispatch"){
  const update=()=>{
   const now=terminalNow(g),arrival=fleetNextArrival(stop.stationId,now);
   p.textContent=arrival==null?"No train scheduled.":"Next arrival: "+terminalLocalTime(arrival)+". "+terminalRailTiming;
   const rows=terminalBoardRows(g.world,stop,now);
   status.textContent=rows.map(row=>row.time+" · "+row.destination+" · Platform "+row.platform+(row.status==="BOARDING"?" · Boarding":"")).join("\\n");
   status.style.whiteSpace="pre-line";
  };
  update();
  if(stop.stationId!==CENTRAL)dialog.append(makeButton("Get a free Route 1 ticket",()=>{if(issueTerminalTicket(g,stop,"route-1"))p.textContent=p.textContent.replace(" Route 1 ticket ready.","")+" Route 1 ticket ready.";}));
  const timer=setInterval(update,1000);dialog.addEventListener("close",()=>clearInterval(timer),{once:true});
 }else if(desk.id==="guide"){
  p.textContent="Terminal 1 serves Westwood, Starlight Boardwalk and Saltglass Bay. The teal and gold Rail Dispatch kiosk is just inside the main entrance. Pick up a free Route 1 ticket, check the departure board, then follow the signs for Platform 1. To reach the other train halls, go down past the waiting lounge and follow the lower concourse. Never cross the tracks. The market and restrooms have separate entrances off the main lobby. The waiting lounge is beyond the ticket office.";
 }else if(desk.id==="tickets"){
  p.textContent="Tickets are sold by route. Walk through an open train door, or choose a stop from the departures menu.";
  const update=()=>{const route=TERMINAL_ROUTES.find(r=>r.id===g.terminalOneTicket?.route);status.textContent=route?"Ticket held for "+route.name+".":"";};
  for(const route of TERMINAL_ROUTES.filter(r=>r.stops.includes(stop.stationId))){
   const label=route.name+" · "+(route.fare?route.fare+" Village Coins":"Free ticket");
   dialog.append(makeButton(label,()=>{if(issueTerminalTicket(g,stop,route.id))update();}));
   const stops=document.createElement("p");stops.textContent="Stops: "+route.stops.map(id=>stationName(g.world,id)).join(" → ");dialog.append(stops);
  }update();
 }else{
  p.textContent="Take something for the journey. Prices are in Village Coins.";
  for(const {id,price,desk:vendor="snacks"} of TERMINAL_SNACKS){
   if(vendor!==desk.id)continue;
   const item=g.world.items?.[id];if(!item)continue;
   dialog.append(makeButton(item.name+" · "+price+" coins",()=>{status.textContent=buyTerminalSnack(g,id)?item.name+" added to your inventory.":"Not enough coins or inventory space.";}));
  }
 }
 if(travelDesk(g,stop)){
  const title=document.createElement("h3"),message=document.createElement("p");
  title.textContent="Station Fast Travel";message.setAttribute("role","status");dialog.append(title,message);
  if(!canCharacterFastTravel(g))message.textContent="Unavailable in Traveler mode. You can still ride the train.";
  else{
   message.textContent="Go directly to a Route 1 station. This does not use your ticket.";
   for(const to of stationFastTravelDestinations(g,stop))dialog.append(makeButton("Fast travel to "+to.stationName,async()=>{
    if(stationTravelPending.has(g))return;
    const buttons=[...dialog.querySelectorAll("button")];buttons.forEach(b=>b.disabled=true);
    message.textContent="Traveling to "+to.stationName+"...";
    const error=await fastTravelFromStation(g,stop,to);
    if(!error){dialog.close();return;}
    message.textContent=error;buttons.forEach(b=>b.disabled=false);
   }));
  }
 }
 dialog.append(makeButton("Close",()=>dialog.close()));
 dialog.addEventListener("cancel",e=>{if(stationTravelPending.has(g))e.preventDefault();});
 dialog.addEventListener("close",()=>{dialog.remove();g.clearKeys();g.canvas?.focus?.();},{once:true});
 g.clearKeys();g.desktopMouse?.release();document.body.append(dialog);dialog.showModal();return true;
}
