// Solo Wheel: all costs and prizes are in-game only. The caller persists the whole
// transaction (new wheel and changed inventory) before animating the selected wedge.
import {ITEMS,SOLO_STORE_ITEMS} from "./axolotl-civilisation-shop-core.mjs?v=solo-star-catalog-1";
export const WHEEL_PAID_CAP=10;
const legacyPrizes=[
  {id:"food-crate",label:"150 Food",weight:220,type:"resource",item:"food",quantity:150},
  {id:"wood-crate",label:"150 Wood",weight:220,type:"resource",item:"wood",quantity:150},
  {id:"stone-crate",label:"150 Stone",weight:170,type:"resource",item:"stone",quantity:150},
  {id:"iron-crate",label:"150 Iron",weight:150,type:"resource",item:"iron",quantity:150},
  {id:"gold-pouch",label:"250 Gold",weight:150,type:"resource",item:"gold",quantity:250},
  {id:"cross-medal",label:"Cross Medal",weight:65,type:"medal",item:"cross",quantity:1},
  {id:"rose-medal",label:"Rose Medal",weight:20,type:"medal",item:"rose",quantity:1},
  {id:"builders-script",label:"Builder’s Script",weight:5,type:"builderScript",quantity:1},
];
const storePrizes=SOLO_STORE_ITEMS.filter(id=>id!=="builderScript").map(id=>({id:"store-"+id,label:ITEMS[id].name,
  weight:Math.max(1,Math.round(12000/ITEMS[id].price)),type:"storeItem",item:id,quantity:1}));
const allPrizes=[...legacyPrizes,...storePrizes], PRIZE_WEIGHT=allPrizes.reduce((sum,prize)=>sum+prize.weight,0);
export const WHEEL_PRIZES=Object.freeze(allPrizes.map(prize=>Object.freeze({...prize,odds:prize.weight/PRIZE_WEIGHT})));
const validDay=day=>typeof day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&
  Number.isFinite(Date.parse(day+"T00:00:00Z"))&&new Date(day+"T00:00:00Z").toISOString().slice(0,10)===day;
const uint=(value,max)=>Number.isSafeInteger(value)&&value>=0?Math.min(max,value):0;
const prizes=new Map(WHEEL_PRIZES.map(prize=>[prize.id,prize]));

export function restorePrizeWheel(raw,day){
  // A reversed device clock never regenerates a previously issued daily ticket.
  const savedDay=validDay(raw?.day)?raw.day:null;
  const nextDay=validDay(day)&&(!savedDay||day>savedDay)?day:savedDay;
  const free=Boolean(nextDay&&(nextDay!==savedDay||raw?.free===true));
  const paid=uint(raw?.paid,WHEEL_PAID_CAP), sequence=uint(raw?.sequence,Number.MAX_SAFE_INTEGER);
  const entry=raw?.last;
  const last=entry?.id===sequence&&sequence>0&&validDay(entry.day)&&entry.day<=nextDay&&
    prizes.has(entry.prize)&&(entry.ticket==="free"||entry.ticket==="paid")?
    {id:entry.id,day:entry.day,prize:entry.prize,ticket:entry.ticket}:null;
  return {day:nextDay,free,paid,sequence,last};
}

export function spinPrizeWheel(raw,day,random=Math.random){
  const wheel=restorePrizeWheel(raw,day);
  if(!wheel.day||(!wheel.free&&!wheel.paid)||wheel.sequence>=Number.MAX_SAFE_INTEGER)return null;
  const roll=random();
  if(!Number.isFinite(roll)||roll<0||roll>=1)return null;
  let cursor=roll*PRIZE_WEIGHT;
  const reward=WHEEL_PRIZES.find(prize=>(cursor-=prize.weight)<0);
  if(!reward)return null;
  const ticket=wheel.free?"free":"paid", id=wheel.sequence+1;
  return {wheel:{...wheel,free:false,paid:wheel.paid-Number(ticket==="paid"),sequence:id,
    last:{id,day:wheel.day,prize:reward.id,ticket}},reward};
}
