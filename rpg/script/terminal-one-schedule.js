const DAY=1440,CYCLE=240,OFFSET=125;
const stationIds=Object.freeze(["willowfin-central","terminal-one-intermediate","starlight-boardwalk","terminal-one-coast"]);
export const TERMINAL_ONE=Object.freeze({id:"terminal-1",activeTrack:1,reservedTracks:Object.freeze([2,3,4]),stationIds,cycle:CYCLE,
 origins:Object.freeze(Array.from({length:DAY/CYCLE},(_,i)=>OFFSET+i*CYCLE)),
 slots:Object.freeze([[0,26,0,1,1],[26,31,1,1,1],[31,67,1,2,1],[67,73,2,2,1],[73,97,2,3,1],[97,122,3,3,-1],[122,146,3,2,-1],[146,152,2,2,-1],[152,188,2,1,-1],[188,193,1,1,-1],[193,219,1,0,-1],[219,240,0,0,1]].map(Object.freeze))});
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
 if(route.origins.some((m,i)=>(route.origins[i+1]??(route.origins[0]+DAY))-m<route.cycle))errors.push("Track 1 occupancy overlaps, including midnight");
 return errors;
}
const validDefault=validateTerminalOneSchedule().length===0;
const valid=route=>route===TERMINAL_ONE?validDefault:validateTerminalOneSchedule(route).length===0;
export function terminalOneServiceAt(gameMinutes,route=TERMINAL_ONE){
 if(!Number.isFinite(gameMinutes)||!valid(route))return null;
 const phase=mod(gameMinutes,DAY),origin=route.origins.findLast(m=>m<=phase)??route.origins.at(-1),t=mod(phase-origin,DAY);
 const slot=route.slots.find(([a,b])=>t>=a&&t<b);if(!slot)return null;
 const [a,b,f,d,direction]=slot;
 const central=f===0&&d===0, elapsed=t-a;
 const turnback=central?(elapsed<4?"alighting":elapsed<13?"turning":"boarding"):undefined;
 const turnProgress=(elapsed-4)/9;
 return {turnback,...(turnback==="turning"?{turnbackProgress:turnProgress**2*(3-2*turnProgress)}:{}),track:1,phase:f===d?(f>0&&f<route.stationIds.length-1?"dwell":"turnaround"):"moving",from:route.stationIds[f],to:route.stationIds[d],direction:turnback==="alighting"?-1:direction,progress:(t-a)/(b-a),minutesRemaining:b-t,cycleStart:gameMinutes-t};
}
export function terminalOneDepartures(stopId,gameMinutes,count=4,route=TERMINAL_ONE){
 if(!Number.isFinite(gameMinutes)||!Number.isFinite(count)||!valid(route)||!route.stationIds.includes(stopId))return [];
 const limit=Math.max(0,Math.min(20,Math.floor(count))),day=Math.floor(gameMinutes/DAY),out=[];
 const minutes=route.origins.flatMap(o=>route.slots.filter(([, ,f,d])=>f!==d&&route.stationIds[f]===stopId).map(([a,,f,d,direction])=>({offset:o+a,track:1,from:stopId,to:route.stationIds[d],destination:route.stationIds[direction>0?route.stationIds.length-1:0],direction}))).sort((a,b)=>a.offset-b.offset);
 for(let d=day-1;d<=day+limit+1&&out.length<limit;d++)for(const {offset,...event} of minutes){
  const minute=d*DAY+offset;if(minute>=gameMinutes&&out.length<limit)out.push({...event,minute,minuteOfDay:mod(minute,DAY)});
 }
 return out;
}
