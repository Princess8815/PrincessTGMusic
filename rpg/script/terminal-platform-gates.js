import {terminalOneServiceAt} from "./terminal-one-schedule.js";

export const PLATFORM_GATE=Object.freeze({edge:.69,halfOpening:1.38,slide:1.46,thickness:.10});
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const q=clamp(n);return q*q*(3-2*q);};

// Gates serve both unloading on arrival and loading after the train turns.
// Leave time to finish closing while the train is still at the platform.
export function terminalGateOpen(minute){
 const at=terminalOneServiceAt(minute);
 if(at?.from!=="willowfin-central"||at.phase!=="turnaround"||at.turnback==="turning")return 0;
 const elapsed=21-at.minutesRemaining,arrival=at.turnback==="alighting";
 const start=arrival?0:13,end=arrival?4:21;
 return smooth(Math.min((elapsed-start)/.50,(end-elapsed)/.70));
}
export function platformGateLeaves(open){
 const {halfOpening,slide}=PLATFORM_GATE,offset=halfOpening/2+clamp(open)*slide;
 return [-offset,offset];
}
export function platformBarrierRuns(h){
 const gap=PLATFORM_GATE.halfOpening;
 return h.id===1?[[h.v0,-gap],[gap,h.v1]]:[[h.v0,h.v1]];
}
export function platformBarrierBlocked(h,u,v,r,minute){
 const {edge,halfOpening,thickness}=PLATFORM_GATE;
 if(Math.abs(u-(h.track+edge))>=r+thickness/2)return false;
 if(platformBarrierRuns(h).some(([a,b])=>v+r>a&&v-r<b))return true;
 return h.id===1&&platformGateLeaves(terminalGateOpen(minute)).some(at=>Math.abs(v-at)<halfOpening/2+r);
}
