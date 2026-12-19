// Deterministic, continuously running shuttle services. Time is UTC seconds,
 // so opening a map or leaving an area never restarts a train.
import {terminalOneFleet} from "./terminal-one-route.js?v=coach-1-graded-ribbon-1-station-sweep-1-full-size-1-level-boarding-1-station-approach-1-east-loop-1-boarding-solid-1-forecourt-1-vestibule-scale-1-extra-trains-1-all-coach-doors-1-boardwalk-access-1-boardwalk-guards-1";
import {stations,railPath} from "./railway.js";
export const TRAIN_SPEED=3,TRAIN_DWELL=120;
export function buildServices(w){
 const all=stations(w).filter(a=>!a.terminalTrack),byId=new Map(all.map(s=>[s.stationId,s])),seen=new Set(),occupied=new Set(),out=[];
 for(const from of all){
  const ids=from.route.split(",").map(s=>s.trim()).filter(Boolean);
  if(!ids.length)continue;
  const stops=[from,...ids.map(id=>byId.get(id))];if(stops.some(s=>!s)||new Set(stops).size!==stops.length)continue;
  const key=stops.map(s=>s.stationId).join("|"),reverse=[...stops].reverse().map(s=>s.stationId).join("|");if(seen.has(key)||seen.has(reverse))continue;
  const cycle=[...stops,...stops.slice(1,-1).reverse()],legs=[];let time=0,valid=true;
  for(let i=0;i<cycle.length;i++){const a=cycle[i],b=cycle[(i+1)%cycle.length],path=railPath(w,a,b,q=>!q.terminalTrack&&!occupied.has(q.x+","+q.y));if(!path||path.length<2){valid=false;break;}const dwellStart=time;time+=TRAIN_DWELL;const depart=time;time+=(path.length-1)/TRAIN_SPEED;legs.push({from:a,to:b,path,dwellStart,depart,end:time});}
  // Legacy custom shuttles also run exclusively on their own path; two
  // opposite consists are never dispatched onto a shared single track.
  if(valid&&time>0){
   seen.add(key);for(const leg of legs)for(const p of leg.path)occupied.add(p.x+","+p.y);
   out.push({id:key,name:from.stationName+" Express",legs,period:time,offset:0});
  }
 }
 return out;
}
const mod=(n,m)=>((n%m)+m)%m;
export function serviceState(service,now){const phase=mod(now+(service.offset??0),service.period),leg=service.legs.find(l=>phase<l.end)??service.legs[0],waiting=phase<leg.depart,n=waiting?0:Math.min(leg.path.length-1,(phase-leg.depart)*TRAIN_SPEED),i=Math.min(leg.path.length-2,Math.floor(n)),a=leg.path[i],b=leg.path[i+1],f=n-i;
 return {id:service.id,name:service.name,service,leg,phase,waiting,station:waiting?leg.from:null,remaining:waiting?leg.depart-phase:leg.end-phase,x:a.x+.5+(b.x-a.x)*f,z:a.y+.5+(b.y-a.y)*f,y:a.height+(b.height-a.height)*f,dx:b.x-a.x,dz:b.y-a.y};
}
export function liveTrains(w,now=Date.now()/1000){if(!w.railway?.size)return [];if(w.railServicesRevision!==w.assetRevision||!w.railServices){w.railServices=buildServices(w);w.railServicesRevision=w.assetRevision;}return [...w.railServices.map(s=>serviceState(s,now)),...terminalOneFleet(w)];}
export function departures(w,from,now,allowed=()=>true){const result=[];for(const train of liveTrains(w,now)){if(train.terminal)continue;const s=train.service;for(let i=0;i<s.legs.length;i++){const l=s.legs[i];if(l.from.stationId!==from.stationId)continue;const wait=train.waiting&&train.leg===l?0:mod(l.dwellStart-train.phase,s.period);let duration=wait===0?train.remaining:TRAIN_DWELL,valid=true;for(let k=0;k<s.legs.length-1;k++){const leg=s.legs[(i+k)%s.legs.length];if(!leg.path.every(allowed)){valid=false;break;}duration+=(leg.path.length-1)/TRAIN_SPEED;if(leg.to.stationId===from.stationId)break;if(valid)result.push({train:s,to:leg.to,wait,duration,fare:from.fare,boarding:wait===0,legIndex:i});duration+=TRAIN_DWELL;}
 }}return result.sort((a,b)=>a.wait-b.wait||a.duration-b.duration);}
