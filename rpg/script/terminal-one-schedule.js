const DAY=1440,CYCLE=50,OFFSET=125;
export const TERMINAL_HEADWAY=10;
export const TERMINAL_FLEET_SIZE=CYCLE/TERMINAL_HEADWAY;
export const STATION_DWELL_MINUTES=5;
const TURN_MINUTES=4;
const stationIds=Object.freeze(["willowfin-central","terminal-one-intermediate","starlight-boardwalk","terminal-one-coast"]);
export const TERMINAL_ONE=Object.freeze({id:"terminal-1",activeTrack:1,reservedTracks:Object.freeze([2,3,4]),stationIds,cycle:CYCLE,
 origins:Object.freeze([OFFSET]),
 slots:Object.freeze([[0,2,0,1,1],[2,7,1,1,1],[7,11,1,2,1],[11,16,2,2,1],[16,18,2,3,1],[18,23,3,3,-1],[23,25,3,2,-1],[25,30,2,2,-1],[30,34,2,1,-1],[34,39,1,1,-1],[39,41,1,0,-1],[41,50,0,0,1]].map(Object.freeze))});
const mod=(n,d)=>((n%d)+d)%d;
export function validateTerminalOneSchedule(route=TERMINAL_ONE){
 if(!route||!Array.isArray(route.origins)||!Array.isArray(route.slots)||!Array.isArray(route.stationIds))return ["Missing schedule data"];
 const errors=[];
 if(route.stationIds.length!==4||new Set(route.stationIds).size!==4||route.stationIds.some(id=>typeof id!=="string"||!id))errors.push("Four distinct stations are required");
 if(route.activeTrack!==1||!Array.isArray(route.reservedTracks)||route.reservedTracks.join()!=="2,3,4")errors.push("Only track 1 may run; tracks 2 to 4 are reserved");
 if(!Number.isSafeInteger(route.cycle)||route.cycle<=0||route.cycle>DAY)errors.push("Invalid cycle length");
 if(!route.origins.length||route.origins.some((m,i)=>!Number.isSafeInteger(m)||m<0||m>=DAY||i>0&&m<=route.origins[i-1]))errors.push("Origins must be sorted and unique");
 const path=TERMINAL_ONE.slots.map(slot=>slot.slice(2));let next=0;
 if(route.slots.length!==path.length||route.slots.some((slot,i)=>{if(!Array.isArray(slot)||slot.length!==5)return true;const [a,b,...leg]=slot,bad=a!==next||!Number.isSafeInteger(b)||b<=a||leg.join()!==path[i]?.join();next=b;return bad;})||next!==route.cycle)errors.push("Schedule must cover both directions, dwell and terminal turnarounds");
 if(route.slots.some(slot=>Array.isArray(slot)&&slot.length===5&&slot[2]===slot[3]&&slot[1]-slot[0]!==(slot[2]===0?STATION_DWELL_MINUTES+TURN_MINUTES:STATION_DWELL_MINUTES)))errors.push("Each platform stop must last five minutes");
 if(route.origins.some((m,i)=>(route.origins[i+1]??(route.origins[0]+DAY))-m<route.cycle))errors.push("Track 1 occupancy overlaps, including midnight");
 return errors;
}
const validDefault=validateTerminalOneSchedule().length===0;
const valid=route=>route===TERMINAL_ONE?validDefault:validateTerminalOneSchedule(route).length===0;
export function terminalOneServiceAt(gameMinutes,route=TERMINAL_ONE,fleetIndex=0){
 if(!Number.isFinite(gameMinutes)||!valid(route))return null;
 const shifted=gameMinutes-fleetIndex*TERMINAL_HEADWAY;
 const phase=mod(shifted,DAY),origin=route.origins.findLast(m=>m<=phase)??route.origins.at(-1),t=route===TERMINAL_ONE?mod(shifted-OFFSET,CYCLE):mod(phase-origin,DAY);
 const slot=route.slots.find(([a,b])=>t>=a&&t<b);if(!slot)return null;
 const [a,b,f,d,direction]=slot;
 const central=f===0&&d===0,elapsed=t-a;
 const turnback=central?(elapsed<STATION_DWELL_MINUTES?"boarding":"turning"):undefined;
 const turnProgress=(elapsed-STATION_DWELL_MINUTES)/TURN_MINUTES;
 const q=elapsed/(b-a),edge=.15;
 // Ease into and away from the platform while keeping a steady cruise in between.
 const progress=q<edge?q*q/(2*edge*(1-edge)):q>1-edge?1-(1-q)**2/(2*edge*(1-edge)):(q-edge/2)/(1-edge);
 const slotStart=gameMinutes-elapsed,slotEnd=slotStart+(b-a);
 return {fleetIndex,turnback,...(turnback==="turning"?{turnbackProgress:turnProgress**2*(3-2*turnProgress)}:{}),track:direction<0&&f===d&&f>0&&f<route.stationIds.length-1?2:1,phase:f===d?(f>0&&f<route.stationIds.length-1?"dwell":"turnaround"):"moving",from:route.stationIds[f],to:route.stationIds[d],direction,progress,slotStart,slotEnd,stopElapsed:elapsed,minutesRemaining:central&&turnback==="boarding"?STATION_DWELL_MINUTES-elapsed:b-t,cycleStart:gameMinutes-t};
}
export const terminalFleetAt=minute=>Array.from({length:TERMINAL_FLEET_SIZE},(_,i)=>terminalOneServiceAt(minute,TERMINAL_ONE,i)).filter(Boolean);
const ahead=(offset,now,period)=>offset+Math.ceil((now-offset)/period-1e-9)*period;
export function terminalOneDepartures(stopId,gameMinutes,count=4,route=TERMINAL_ONE,platform=null){
 if(!Number.isFinite(gameMinutes)||!Number.isFinite(count)||!valid(route)||!route.stationIds.includes(stopId))return [];
 const period=route===TERMINAL_ONE?TERMINAL_HEADWAY:route.cycle,limit=Math.max(0,Math.min(20,Math.floor(count)));
 const authored=route.slots.filter(([, ,f,d])=>f!==d&&route.stationIds[f]===stopId);
 return authored.flatMap(([a,,f,d,direction])=>{
  const track=direction<0&&f>0&&f<route.stationIds.length-1?2:1;
  if(platform!=null&&platform!==track)return [];
  const start=ahead(route.origins[0]+a-(f===0?TURN_MINUTES:0),gameMinutes,period);
  return Array.from({length:limit},(_,i)=>{const minute=start+i*period;return {minute,minuteOfDay:mod(minute,DAY),track,from:stopId,to:route.stationIds[d],direction,destination:route.stationIds[direction>0?route.stationIds.length-1:0]};});
 }).sort((a,b)=>a.minute-b.minute||a.track-b.track).slice(0,limit);
}

export function fleetNextArrival(station,minute){
 const stop=TERMINAL_ONE.stationIds.indexOf(station);
 if(stop<0||!Number.isFinite(minute))return null;
 return TERMINAL_ONE.slots.filter(([, ,f,to])=>f!==to&&to===stop).map(([,b])=>{
  let at=ahead(TERMINAL_ONE.origins[0]+b,minute,TERMINAL_HEADWAY);
  if(at<=minute+1e-7)at+=TERMINAL_HEADWAY;
  return at;
 }).sort((a,b)=>a-b)[0]??null;
}


// A dispatch changes only the final approach to the requested station, then
// carries the delay forward. Platform dwell never stretches or shrinks.
export function readRailDispatch(value){
 if(!value||!["offset","start","arrival","adjustment"].every(k=>Number.isFinite(value[k])))return null;
 const {offset,start,arrival,adjustment}=value;
 if(arrival<=start||arrival+adjustment<=start||Math.abs(adjustment)>240)return null;
 return {offset,start,arrival,adjustment};
}
export function railServiceMinute(now,plan){
 if(!plan)return now;
 const original=now-plan.offset;
 if(original<=plan.start)return original;
 if(original>=plan.arrival+plan.adjustment)return original-plan.adjustment;
 return plan.start+(original-plan.start)*(plan.arrival-plan.start)/(plan.arrival+plan.adjustment-plan.start);
}
export function railWallMinute(minute,plan){
 if(!plan)return minute;
 if(minute<=plan.start)return minute+plan.offset;
 if(minute>=plan.arrival)return minute+plan.offset+plan.adjustment;
 return plan.start+plan.offset+(minute-plan.start)*(plan.arrival+plan.adjustment-plan.start)/(plan.arrival-plan.start);
}
export function nextTerminalArrival(station,minute){
 const stop=TERMINAL_ONE.stationIds.indexOf(station),out=[];
 if(stop<0||!Number.isFinite(minute))return null;
 const day=Math.floor(minute/DAY);
 for(let d=day-1;d<=day+1;d++)for(const origin of TERMINAL_ONE.origins)for(const [a,b,f,to] of TERMINAL_ONE.slots){
  if(f===to||to!==stop)continue;
  const arrive=d*DAY+origin+b;
  if(arrive>minute+1e-7)out.push({start:d*DAY+origin+a,arrive});
 }
 return out.sort((a,b)=>a.arrive-b.arrive)[0]??null;
}
export function terminalDispatchOptions(station,now,existing){
 const plan=readRailDispatch(existing),offset=plan?plan.offset+plan.adjustment:0;
 if(plan&&now<railWallMinute(plan.arrival,plan))return {busy:true,next:railWallMinute(plan.arrival,plan)};
 const next=nextTerminalArrival(station,now-offset);
 if(!next)return null;
 const start=Math.max(next.start,now-offset),duration=next.arrive-start;
 // Never instant travel: even an accelerated approach takes at least one
 // third of its usual travel time, and the requested lead is at least 5 min.
 const min=Math.max(STATION_DWELL_MINUTES,Math.ceil(start+offset+duration/3-now-1e-7));
 return {min,start,arrival:next.arrive,offset,next:next.arrive+offset,earliest:Math.max(now+STATION_DWELL_MINUTES,start+offset+duration/3)};
}
export function planTerminalArrival(station,now,lead,existing){
 if(!Number.isInteger(lead)||lead<STATION_DWELL_MINUTES||lead>240)return {error:"Choose a whole number from 5 to 240 minutes."};
 return planTerminalArrivalAt(station,now,now+lead,existing);
}
export function planTerminalArrivalAt(station,now,eta,existing){
 if(!Number.isFinite(eta)||eta-now<STATION_DWELL_MINUTES-1e-7||eta-now>240+1e-7)return {error:"Choose an arrival at least 5 minutes and no more than 4 hours away."};
 const q=terminalDispatchOptions(station,now,existing);
 if(!q)return {error:"This station is not on the active route."};
 if(q.busy)return {error:"A dispatch is already scheduled. Wait until that train arrives."};
 if(eta<q.earliest-1e-7)return {error:"From its current position the train needs at least "+q.min+" minutes to get here."};
 return {plan:{offset:q.offset,start:q.start,arrival:q.arrival,adjustment:eta-q.next},eta};
}
