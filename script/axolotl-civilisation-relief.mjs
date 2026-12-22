import {soloSpeed,soloMarchMillis} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs?v=production-cap-1";
import {cityLevel} from "./axolotl-civilisation-city-plots.mjs";
import {worldCity,worldCoordinate,worldDistance} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";

// These are outbound civilian relief convoys, not combat or marketplace marches.
export const RELIEF_RESOURCES=Object.freeze(["food","wood","stone","iron","gold"]);
export const RELIEF_MAX_AMOUNT=100_000;
const MAX_ORDERS=48, MAX_HISTORY=24, MAX_CITY_ORDERS=5;
const CONVOY_SPEED=150, MAX_SERIAL=Number.MAX_SAFE_INTEGER-1;
const stages=[[1,2],[4,3],[5,4],[8,5],[10,6]];
export function reliefSpeed(level){
  return stages.reduce((speed,[at,multiplier])=>level>=at?multiplier:speed,1);
}
const id=value=>typeof value==="string"&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(value)?value:null;
const cityId=value=>Number.isSafeInteger(value)&&value>0?value:id(value);
const stamp=value=>Number.isSafeInteger(value)&&value>=0;
const quantity=value=>Number.isSafeInteger(value)&&value>=1&&value<=RELIEF_MAX_AMOUNT;
const array=value=>Array.isArray(value)?value:[];
const name=value=>typeof value==="string"?value.trim().slice(0,70):"";
const list=source=>array(source).filter(Boolean);
const region=record=>Number.isSafeInteger(record?.region)&&record.region>0?record.region:1;
const ownAlliance=ai=>ai?.playerAlliance?list(ai.alliances).find(a=>a.id===ai.playerAlliance):null;
export const reliefOriginMatches=(origin,order)=>{
  if(!origin||String(origin.id)!==String(order?.originId)||region(origin)!==order.originRegion)return false;
  const point=worldCity(origin);
  return point.x===order.originX&&point.y===order.originY;
};
export function reliefTargets(ai,origin){
  const alliance=ownAlliance(ai);
  if(!alliance||ai?.gameOver)return [];
  return list(ai.rivals).filter(r=>array(alliance.members).includes(r.id)&&r.allianceId===alliance.id&&
    worldCoordinate(r.x)&&worldCoordinate(r.y)&&(!origin||region(r)===region(origin))&&
    !list(ai.incoming).some(march=>march.attacker===r.id));
}

function restoreOrder(row){
  if(!row||!Number.isSafeInteger(row.id)||row.id<1||row.id>MAX_SERIAL||
     !cityId(row.originId)||!id(row.targetId)||!id(row.allianceId)||!quantity(row.amount)||
     !RELIEF_RESOURCES.includes(row.resource)||!stamp(row.sentAt)||!stamp(row.arrivesAt)||
     row.arrivesAt<=row.sentAt||row.arrivesAt-row.sentAt>7*24*60*60*1000||
     ![2,3,4,5,6].includes(row.multiplier)||!worldCoordinate(row.originX)||!worldCoordinate(row.originY)||
     !Number.isSafeInteger(row.originRegion)||row.originRegion<1)return null;
  const order={id:row.id,originId:row.originId,originX:row.originX,originY:row.originY,originRegion:row.originRegion,
    targetId:row.targetId,targetName:name(row.targetName)||"Ally",allianceId:row.allianceId,resource:row.resource,
    amount:row.amount,sentAt:row.sentAt,arrivesAt:row.arrivesAt,multiplier:row.multiplier};
  if(row.refundPending===true)order.refundPending=true;
  return order;
}
export function normalizeRelief(raw){
  const seen=new Set(),orders=[],history=[];
  // A resolved ID can never be restored as a pending convoy.
  for(const row of array(raw?.history).slice(-MAX_HISTORY)){
    const order=restoreOrder(row);
    if(!order||seen.has(order.id)||!stamp(row.at)||row.at<order.sentAt||
       !["delivered","refunded"].includes(row.status))continue;
    seen.add(order.id); delete order.refundPending;
    history.push({...order,at:row.at,status:row.status,...(row.status==="delivered"?{
      powerGain:Number.isSafeInteger(row.powerGain)?Math.max(0,Math.min(100,row.powerGain)):0,
      prestigeGain:Number.isSafeInteger(row.prestigeGain)?Math.max(0,Math.min(200,row.prestigeGain)):0}:{}),
      ...(row.reason==="alliance"?{reason:"alliance"}:{})});
  }
  for(const row of array(raw?.orders).slice(0,MAX_ORDERS)){
    const order=restoreOrder(row);
    if(order&&!seen.has(order.id)){seen.add(order.id);orders.push(order);}
  }
  const serial=Number.isSafeInteger(raw?.serial)&&raw.serial>=0?Math.min(raw.serial,MAX_SERIAL):0;
  return {serial:Math.max(serial,...seen),orders,history};
}

export function quoteReliefAid({relief,ai,city,origin,targetId,resource,amount,now}={}){
  const no=message=>({ok:false,message});
  if(!relief||!Array.isArray(relief.orders)||!Array.isArray(relief.history)||
     !stamp(relief.serial)||relief.serial>=MAX_SERIAL||!stamp(now)||!city?.resources||!cityId(origin?.id))
    return no("Relief convoys are unavailable in this city.");
  const level=cityLevel(city,"reliefStation");
  if(!(level>=1))return no("Build a Relief Station in this city first.");
  if(!ownAlliance(ai)||ai?.gameOver)return no("Join an alliance to send relief supplies.");
  const target=reliefTargets(ai,origin).find(r=>r.id===targetId);
  if(!target)return no("Choose a current NPC alliance member in this region.");
  if(!RELIEF_RESOURCES.includes(resource)||!quantity(amount))
    return no("Choose a resource and enter a whole amount from 1 to 100,000.");
  if(!Number.isFinite(city.resources[resource])||city.resources[resource]<amount)
    return no("This city does not have enough "+resource+".");
  if(relief.orders.length>=MAX_ORDERS||relief.orders.filter(o=>String(o.originId)===String(origin.id)).length>=MAX_CITY_ORDERS)
    return no("Too many relief convoys are already in transit from here.");
  const from=worldCity(origin),distance=worldDistance(from,target),multiplier=reliefSpeed(level);
  const travelMs=soloMarchMillis(city,Math.max(1000,Math.ceil(distance*2400/(CONVOY_SPEED*multiplier))*1000));
  if(!stamp(now+travelMs))return no("This relief route is unavailable.");
  return {ok:true,message:"Relief route available.",distance,travelMs,order:{id:relief.serial+1,
    originId:origin.id,originX:from.x,originY:from.y,originRegion:region(origin),
    allianceId:ai.playerAlliance,targetId:target.id,targetName:name(target.name)||"Ally",resource,
    amount,sentAt:now,arrivesAt:now+travelMs,multiplier}};
}
export function sendReliefAid(args){
  const result=quoteReliefAid(args);
  if(!result.ok)return result;
  const {order}=result,{city,relief}=args;
  city.resources[order.resource]=(Math.round(city.resources[order.resource]*100)-order.amount*100)/100;
  relief.serial=order.id;
  relief.orders.push(order);
  return {...result,message:"Relief convoy dispatched to "+order.targetName+"."};
}

function creditCity(getCity,order){
  const city=getCity(order.originId,order), before=city?.resources?.[order.resource];
  // Only the caller's owned original city qualifies; missing cities stay pending.
  if(!Number.isFinite(before)||before<0||before>MAX_STORAGE-order.amount)return false;
  city.resources[order.resource]=(Math.round(before*100)+order.amount*100)/100;
  return true;
}
function aidRival(target,amount){
  const beforePower=Number.isSafeInteger(target.power)?Math.max(0,Math.min(240_000,target.power)):0;
  const beforePrestige=Number.isSafeInteger(target.prestige)?Math.max(0,Math.min(1_000_000_000,target.prestige)):0;
  target.power=Math.min(240_000,beforePower+Math.min(100,Math.ceil(amount/100)));
  target.prestige=Math.min(1_000_000_000,beforePrestige+Math.min(200,Math.ceil(amount/50)));
  return {powerGain:target.power-beforePower,prestigeGain:target.prestige-beforePrestige};
}
export function advanceReliefAid({relief,ai,now,getCity=()=>null}={}){
  if(!relief||!Array.isArray(relief.orders)||!Array.isArray(relief.history)||!stamp(now))return [];
  const targets=new Map(reliefTargets(ai).map(r=>[r.id,r])),resolved=[],pending=[];
  for(const order of relief.orders){
    if(now<order.sentAt){pending.push(order);continue;}
    const recipient=targets.get(order.targetId),stillAllied=recipient&&ai.playerAlliance===order.allianceId&&region(recipient)===order.originRegion;
    const returning=order.refundPending===true||!stillAllied;
    if(returning){
      if(!creditCity(getCity,order)){order.refundPending=true;pending.push(order);continue;}
      const row={...order,at:now,status:"refunded",reason:"alliance"};delete row.refundPending;resolved.push(row);
    }else if(now>=order.arrivesAt){
      resolved.push({...order,at:order.arrivesAt,status:"delivered",...aidRival(recipient,order.amount)});
    }else pending.push(order);
  }
  // Preserve the array object if possible; callers can use references in UI.
  relief.orders.splice(0,relief.orders.length,...pending);
  if(resolved.length){
    relief.history.push(...resolved);
    if(relief.history.length>MAX_HISTORY)relief.history.splice(0,relief.history.length-MAX_HISTORY);
  }
  return resolved;
}
