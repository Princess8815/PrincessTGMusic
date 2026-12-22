import {durationLabel} from "./axolotl-civilisation-tech.mjs?v=production-cap-1";

export const marchDeadline=order=>order?.returnsAt??order?.arrivesAt;
export const validMarch=order=>Number.isFinite(marchDeadline(order));
export const marchEnded=(order,now)=>validMarch(order)&&marchDeadline(order)<=now;

export function marchTime(order,now){
  if(!validMarch(order))return "";
  return marchEnded(order,now)?"Resolving":durationLabel(Math.ceil((marchDeadline(order)-now)/1000));
}

export function marchCountdown(order,now){
  const value=marchTime(order,now);
  if(!value||marchEnded(order,now))return value;
  return (order.returnsAt?"Home in ":"Arrives in ")+value;
}

// The server alone decides whether an army arrived, survived, and returned.
export function marchRefreshDue(groups,gameNow,elapsed,{paused=false,catchingUp=false}={}){
  if(elapsed>=15_000)return true;
  return !paused&&!catchingUp&&elapsed>=2_000&&
    ["outgoing","returning","incoming"].some(group=>(groups?.[group]??[]).some(order=>!order.covert&&marchEnded(order,gameNow)));
}
