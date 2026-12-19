import {RAIL_PREVIEW_ENABLED} from "./terminal-rail-preview.js?v=extra-trains-1-extra-trains-1";
const DAY=1440,CYCLE=30,OFFSET=125;
export const TERMINAL_HEADWAY=10;
export const TERMINAL_FLEET_SIZE=CYCLE/TERMINAL_HEADWAY;
export const STATION_DWELL_MINUTES=2;
const stationIds=Object.freeze(["willowfin-central","terminal-one-intermediate","starlight-boardwalk","terminal-one-coast"]);
export const TERMINAL_ONE=Object.freeze({id:"terminal-1",activeTrack:1,reservedTracks:Object.freeze([2,3,4]),stationIds,cycle:CYCLE,headway:TERMINAL_HEADWAY,mode:"regular",
 origins:Object.freeze([OFFSET]),
 slots:Object.freeze([[0,2,0,1,1],[2,4,1,1,1],[4,9,1,2,1],[9,10,2,2,1],[10,12,2,3,1],[12,14,3,3,-1],[14,16,3,2,-1],[16,17,2,2,-1],[17,22,2,1,-1],[22,24,1,1,-1],[24,28,1,0,-1],[28,30,0,0,1]].map(Object.freeze))});
// Keep the shared Boardwalk track clear between opposite-direction trains.
const previewStops=[23,7,30,7,23,30];
const previewSlots=[];let seconds=0,stopIndex=0;
for(const [a,b,f,d,dir] of TERMINAL_ONE.slots){const duration=f!==d?(b-a)*60:previewStops[stopIndex++];previewSlots.push(Object.freeze([seconds/60,(seconds+duration)/60,f,d,dir]));seconds+=duration;}
export const TERMINAL_PREVIEW=Object.freeze({...TERMINAL_ONE,cycle:seconds/60,headway:1,mode:"test",dwell:0.5,slots:Object.freeze(previewSlots)});
export const ACTIVE_TERMINAL=RAIL_PREVIEW_ENABLED?TERMINAL_PREVIEW:TERMINAL_ONE;
export const terminalHeadway=route=>route.headway??(route===TERMINAL_ONE?TERMINAL_HEADWAY:route.cycle);
export const terminalFleetSize=(route=ACTIVE_TERMINAL)=>Math.round(route.cycle/terminalHeadway(route));
const mod=(n,d)=>((n%d)+d)%d;
export function validateTerminalOneSchedule(route=TERMINAL_ONE){
 if(!route||!Array.isArray(route.origins)||!Array.isArray(route.slots)||!Array.isArray(route.stationIds))return ["Missing schedule data"];
 const errors=[];
 if(route.stationIds.length!==4||new Set(route.stationIds).size!==4||route.stationIds.some(id=>typeof id!=="string"||!id))errors.push("Four distinct stations are required");
 if(route.activeTrack!==1||!Array.isArray(route.reservedTracks)||route.reservedTracks.join()!=="2,3,4")errors.push("Only track 1 may run; tracks 2 to 4 are reserved");
 if(!Number.isSafeInteger(route.cycle)||route.cycle<=0||route.cycle>DAY)errors.push("Invalid cycle length");
 if(!route.origins.length||route.origins.some((m,i)=>!Number.isSafeInteger(m)||m<0||m>=DAY||i>0&&m<=route.origins[i-1]))errors.push("Origins must be sorted and unique");
 const path=TERMINAL_ONE.slots.map(slot=>slot.slice(2));let next=0;
 if(route.slots.length!==path.length||route.slots.some((slot,i)=>{if(!Array.isArray(slot)||slot.length!==5)return true;const [a,b,...leg]=slot,bad=a!==next||!Number.isFinite(b)||Math.abs(b*60-Math.round(b*60))>1e-6||b<=a||leg.join()!==path[i]?.join();next=b;return bad;})||next!==route.cycle)errors.push("Schedule must cover both directions, dwell and terminal turnarounds");
 if(route.slots.some(slot=>Array.isArray(slot)&&slot.length===5&&slot[2]===slot[3]&&Math.abs(slot[1]-slot[0]-(route.mode==="test"?(TERMINAL_PREVIEW.slots[route.slots.indexOf(slot)][1]-TERMINAL_PREVIEW.slots[route.slots.indexOf(slot)][0]):slot[2]===2?1:STATION_DWELL_MINUTES))>1e-6))errors.push("Each platform stop must match its timetable");
 if(route.origins.some((m,i)=>(route.origins[i+1]??(route.origins[0]+DAY))-m<route.cycle))errors.push("Track 1 occupancy overlaps, including midnight");
 return errors;
}
const validDefault=validateTerminalOneSchedule().length===0;
const validPreview=validateTerminalOneSchedule(TERMINAL_PREVIEW).length===0;
const valid=route=>route===TERMINAL_ONE?validDefault:route.mode==="test"?validPreview:validateTerminalOneSchedule(route).length===0;
export function terminalOneServiceAt(gameMinutes,route=ACTIVE_TERMINAL,fleetIndex=0){
 if(!Number.isFinite(gameMinutes)||!valid(route))return null;
 const headway=terminalHeadway(route),shifted=gameMinutes-fleetIndex*headway;
 const phase=mod(shifted,DAY),origin=route.origins.findLast(m=>m<=phase)??route.origins.at(-1),t0=(route.mode==="regular"||route.mode==="test")?mod(shifted-route.origins[0],route.cycle):mod(phase-origin,DAY);
 const snap=route.mode==="test"?route.slots.find(([a])=>Math.abs(a-t0)<6e-8)?.[0]:undefined,t=snap??t0;
 const slot=route.slots.find(([a,b])=>t>=a&&t<b);if(!slot)return null;
 const [a,b,f,d,direction]=slot;
 const central=f===0&&d===0,elapsed=t-a;
 const turnback=central?"boarding":undefined;
 const q=elapsed/(b-a),edge=f===2||d===2?.012:.15;
 // Ease into and away from the platform while keeping a steady cruise in between.
 const progress=q<edge?q*q/(2*edge*(1-edge)):q>1-edge?1-(1-q)**2/(2*edge*(1-edge)):(q-edge/2)/(1-edge);
 const slotStart=gameMinutes-elapsed,slotEnd=slotStart+(b-a);
 return {fleetIndex,headway,cycle:route.cycle,turnback,track:direction<0&&f===d&&f===1?2:1,phase:f===d?(f>0&&f<route.stationIds.length-1?"dwell":"turnaround"):"moving",from:route.stationIds[f],to:route.stationIds[d],direction,progress,slotStart,slotEnd,stopElapsed:elapsed,minutesRemaining:b-t,cycleStart:gameMinutes-t};
}
export const terminalFleetAt=(minute,route=ACTIVE_TERMINAL)=>Array.from({length:terminalFleetSize(route)},(_,i)=>terminalOneServiceAt(minute,route,i)).filter(Boolean);
const ahead=(offset,now,period)=>offset+Math.ceil((now-offset)/period-1e-9)*period;
export function terminalOneDepartures(stopId,gameMinutes,count=4,route=ACTIVE_TERMINAL,platform=null){
 if(!Number.isFinite(gameMinutes)||!Number.isFinite(count)||!valid(route)||!route.stationIds.includes(stopId))return [];
 const period=terminalHeadway(route),limit=Math.max(0,Math.min(20,Math.floor(count)));
 const authored=route.slots.filter(([, ,f,d])=>f!==d&&route.stationIds[f]===stopId);
 return authored.flatMap(([a,,f,d,direction])=>{
  const track=direction<0&&f===1?2:1;
  if(platform!=null&&platform!==track)return [];
  const start=ahead(route.origins[0]+a,gameMinutes,period);
  return Array.from({length:limit},(_,i)=>{const minute=start+i*period;return {minute,minuteOfDay:mod(minute,DAY),track,from:stopId,to:route.stationIds[d],direction,destination:route.stationIds[direction>0?route.stationIds.length-1:0]};});
 }).sort((a,b)=>a.minute-b.minute||a.track-b.track).slice(0,limit);
}

export function fleetNextArrival(station,minute,route=ACTIVE_TERMINAL){
 const stop=route.stationIds.indexOf(station),headway=terminalHeadway(route);
 if(stop<0||!Number.isFinite(minute))return null;
 return route.slots.filter(([, ,f,to])=>f!==to&&to===stop).map(([,b])=>{
  let at=ahead(route.origins[0]+b,minute,headway);
  if(at<=minute+1e-7)at+=headway;
  return at;
 }).sort((a,b)=>a-b)[0]??null;
}
