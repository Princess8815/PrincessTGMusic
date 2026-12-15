import {formatTime} from "./calendar.js";
import {TERMINAL_ONE,terminalOneDepartures,terminalOneServiceAt} from "./terminal-one-schedule.js";
const CENTRAL="willowfin-central";
const LABELS={"willowfin-central":"Willowfin Central","terminal-one-intermediate":"Westwood","starlight-boardwalk":"Starlight Boardwalk","terminal-one-coast":"Saltglass Bay"};
export const TERMINAL_DESKS=Object.freeze([
 {id:"guide",name:"Station guide",u:13.58,v:.96,useU:12.55,useV:.96},
 {id:"tickets",name:"Ticket counter",u:4.08,v:4.55,useU:5.36,useV:4.55},
 {id:"snacks",name:"Reefside Refreshments",u:18.75,v:5.0,useU:17.62,useV:5.0},
 {id:"farm",name:"Willowfin Farm Stand",u:18.75,v:14.6,useU:17.62,useV:14.6}
].map(Object.freeze));
export const TERMINAL_SNACKS=Object.freeze([{id:"berry",price:2},{id:"cooked_shrimp",price:4},{id:"carrot",price:3,desk:"farm"}].map(Object.freeze));
const stationName=(w,id)=>w.terminalOne?.stops.get(id)?.stationName??LABELS[id]??id;
const outgoing=TERMINAL_ONE.stationIds.slice(1);
const blocked=g=>g.saves?.blocked||g.saves?.deathPending||g.saves?.bankPending||g.combat?.hostile?.()||g.player?.mount;
export function terminalLocal(g,stop){
 const t=g.world.tileSize,dx=g.player.x/t-stop.x-.5,dz=g.player.y/t-stop.y-.5;
 return stop.rotation===1?[dz,-dx]:[dx,dz];
}
export function terminalServiceNear(g,stop){
 if(!g.player||g.scene!==g.world||stop?.stationId!==CENTRAL)return null;
 const [u,v]=terminalLocal(g,stop);
 return TERMINAL_DESKS.find(d=>Math.hypot(u-d.useU,v-d.useV)<.95)??null;
}
export function terminalPlatformNear(g,stop){
 if(stop?.stationId!==CENTRAL)return true;
 if(!g.player||g.scene!==g.world)return false;
 const [u,v]=terminalLocal(g,stop);
 return u>=.90&&u<=1.55&&Math.abs(v)<2.5;
}
export function issueTerminalTicket(g,from,to){
 if(blocked(g)||from?.stationId!==CENTRAL||!outgoing.includes(to))return false;
 g.terminalOneTicket={from:CENTRAL,to};return true;
}
export function terminalTicketValid(g,from,to){
 return from?.stationId!==CENTRAL||(g.terminalOneTicket?.from===CENTRAL&&g.terminalOneTicket.to===(typeof to==="string"?to:to?.stationId));
}
export function consumeTerminalTicket(g,from,to){
 if(from?.stationId===CENTRAL&&terminalTicketValid(g,from,to))g.terminalOneTicket=null;
}
export function buyTerminalSnack(g,id){
 const snack=TERMINAL_SNACKS.find(s=>s.id===id);
 if(blocked(g)||!snack||!g.world?.items?.[id])return false;
 const success=g.inventory?.exchange?.([{id:"coin",quantity:snack.price}],[{id,quantity:1}])===true;
 if(success)void g.saves?.save?.();return success;
}
export function terminalBoardRows(w,stop,now,count=4){
 const scheduled=terminalOneServiceAt(now),boarding=scheduled?.from===stop.stationId&&scheduled?.to===stop.stationId&&["dwell","turnaround"].includes(scheduled?.phase)&&(!scheduled.turnback||scheduled.turnback==="boarding");
 return terminalOneDepartures(stop.stationId,now,count).map((row,i)=>({time:formatTime(row.minuteOfDay),destination:stationName(w,row.destination),platform:row.track,status:i===0&&boarding&&row.direction===scheduled.direction?"BOARDING":"ON TIME"}));
}
export function drawStationServices(add,world,station,sign,screen){
 if(station?.stationId!==CENTRAL)return;
 const r=station.rotation??0,c=Math.round(Math.cos(r*Math.PI/2)),s=Math.round(Math.sin(r*Math.PI/2)),base=station.height;
 const at=(u,v)=>[station.x+.5+c*u-s*v,station.y+.5+s*u+c*v];
 const box=(color,u,h,v,w,t,d,shape="box")=>{const [x,z]=at(u,v);add(shape,color,x,base+h,z,w,t,d,-r*Math.PI/2);};
 const frame=(u,v)=>({r:r-1,toWorld:(x,z)=>at(u+z,v-x)});
 const label=(text,u,h,v,w,d)=>sign?.(text,0,base+h,0,w,d,false,frame(u,v),false);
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
 const rows=minutes=>terminalBoardRows(world,station,minutes,3);
 screen?.(station.stationId,rows,0,base+3.65,0,3.5,1.08,{r,toWorld:(x,z)=>at(11.38+x,-.90+z)},true);
 box(dark,2.99,2.72,2.1,.12,.78,2.62);
 screen?.(station.stationId,rows,0,base+2.72,0,2.49,.70,frame(2.905,2.1),true);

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
 if(desk.id==="guide"){
  p.textContent="Terminal 1 serves Westwood, Starlight Boardwalk and Saltglass Bay. Pick up a free ticket, check the departure board, then follow the signs for Platform 1. To reach the other train halls, go down past the waiting lounge and follow the lower concourse. Never cross the tracks. The market and restrooms have separate entrances off the main lobby. The waiting lounge is beyond the ticket office.";
 }else if(desk.id==="tickets"){
  p.textContent="Starlight Express · Terminal 1. Choose your destination, then take your free ticket to the platform.";
  const update=()=>{status.textContent=g.terminalOneTicket?"Ticket held for "+stationName(g.world,g.terminalOneTicket.to)+".":"";};
  for(const id of outgoing)dialog.append(makeButton(stationName(g.world,id)+" · Free ticket",()=>{if(issueTerminalTicket(g,stop,id))update();}));update();
 }else{
  p.textContent="Take something for the journey. Prices are in Village Coins.";
  for(const {id,price,desk:vendor="snacks"} of TERMINAL_SNACKS){
   if(vendor!==desk.id)continue;
   const item=g.world.items?.[id];if(!item)continue;
   dialog.append(makeButton(item.name+" · "+price+" coins",()=>{status.textContent=buyTerminalSnack(g,id)?item.name+" added to your inventory.":"Not enough coins or inventory space.";}));
  }
 }
 dialog.append(makeButton("Close",()=>dialog.close()));
 dialog.addEventListener("close",()=>{dialog.remove();g.clearKeys();g.canvas?.focus?.();},{once:true});
 g.clearKeys();g.desktopMouse?.release();document.body.append(dialog);dialog.showModal();return true;
}
