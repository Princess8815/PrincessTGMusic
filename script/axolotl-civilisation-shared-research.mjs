import {TECH_IDS,techMaxLevel,researchQuote,TECH_POINT_LIMIT_UNITS} from "./axolotl-civilisation-tech.mjs?v=classic-parity-1";
import {CLASSIC_RESEARCH_PRICE_PROFILE} from "./axolotl-civilisation-classic-research.mjs?v=classic-parity-1";
import {LEGACY_HOUSING_RESEARCH} from "./axolotl-civilisation-city-plots.mjs";
import {MAX_STORAGE,resourceCap} from "./axolotl-civilisation-storage.mjs?v=classic-parity-1";

const unshared=new Set([...LEGACY_HOUSING_RESEARCH,"landManagement","musterGrounds","garrisonNetwork"]);
export const SHARED_RESEARCH_IDS=Object.freeze(TECH_IDS.filter(id=>!unshared.has(id)));
const tracked=new Set(SHARED_RESEARCH_IDS);
const object=value=>value&&typeof value==="object"&&!Array.isArray(value);
const technologies=value=>object(value?.techLevels)?value.techLevels:value;
const levelOf=(levels,id)=>Number.isSafeInteger(levels?.[id])?Math.min(techMaxLevel(id),Math.max(0,levels[id])):0;
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const stock=value=>Number.isFinite(value)&&value>=0?Math.min(MAX_STORAGE,value):0;
const supplies=["food","wood","stone","iron","gold"];

export function normalizeSharedResearch(raw){
  const levels=technologies(raw);
  return Object.fromEntries(SHARED_RESEARCH_IDS.map(id=>[id,levelOf(levels,id)]));
}
export function mergeSharedResearch(base,states=[]){
  const result=normalizeSharedResearch(base);
  for(const state of Array.isArray(states)?states:[]){
    const levels=technologies(state);
    for(const id of SHARED_RESEARCH_IDS)result[id]=Math.max(result[id],levelOf(levels,id));
  }
  return result;
}
export function applySharedResearch(city,levels){
  if(!object(city))return false;
  const canonical=normalizeSharedResearch(levels);
  const target=object(city.techLevels)?city.techLevels:(city.techLevels={});
  let changed=false;
  for(const id of SHARED_RESEARCH_IDS)if(target[id]!==canonical[id]){target[id]=canonical[id];changed=true;}
  return changed;
}
// Same technology cannot be queued in two Academies at once. The caller can
// exclude its own city/order, and show the blocking city's label if supplied.
export const sharedResearchBlock=(id,otherOrders=[])=>tracked.has(id)&&Array.isArray(otherOrders)
  ?(otherOrders.find(row=>(row?.research??row?.order??row)?.id===id)??null):null;

function researchRefund(city,id,targetLevel,paidCosts,priceProfile){
  const originalPrices=priceProfile===CLASSIC_RESEARCH_PRICE_PROFILE&&object(paidCosts);
  const quote=researchQuote({...city,techLevels:{...city.techLevels,[id]:targetLevel-1}},id,{legacyPricing:!originalPrices});
  if(!quote)return;
  if(!quote.costs){
    if(integer(quote.cost))city.techPoints=Math.min(TECH_POINT_LIMIT_UNITS,(integer(city.techPoints)?city.techPoints:0)+quote.cost*100);
    return;
  }
  if(!object(city.resources))city.resources={};
  const resources=city.resources;
  for(const name of supplies){
    if(!Object.hasOwn(quote.costs,name))continue;
    // The original tier quote is authoritative for old saves and an upper
    // bound for an explicit paid quote. Never credit uncharged resources.
    const amount=object(paidCosts)?(integer(paidCosts[name])?Math.min(paidCosts[name],quote.costs[name]):0):quote.costs[name];
    if(amount>0)resources[name]=Math.min(MAX_STORAGE,(Math.round(stock(resources[name])*100)+amount*100)/100);
  }
  if(supplies.some(name=>(resources[name]??0)>resourceCap(city,name)))city.keptStock=true;
}
const citiesOf=campaign=>[
  campaign.capital,
  ...(Array.isArray(campaign.empire?.cities)?campaign.empire.cities.map(row=>row?.state):[]),
].filter(object);

// Initial load/import only: retain learned knowledge, pin the tier each city
// paid for, and cancel/refund overlapping or globally completed orders.
export function migrateSharedResearch(campaign){
  if(!object(campaign))return normalizeSharedResearch(null);
  const cities=citiesOf(campaign), levels=mergeSharedResearch(campaign.sharedResearch,cities);
  const orders=[];
  for(const [index,city] of cities.entries()){
    const order=city.research;
    if(!object(order)||!tracked.has(order.id))continue;
    const targetLevel=order.targetLevel===undefined?levelOf(city.techLevels,order.id)+1:order.targetLevel;
    if(!integer(targetLevel)||targetLevel<1||targetLevel>techMaxLevel(order.id)||!integer(order.finishesAt)||order.finishesAt===0){
      city.research=null;
      continue;
    }
    orders.push({index,city,order,targetLevel});
  }
  orders.sort((a,b)=>a.order.finishesAt-b.order.finishesAt||a.index-b.index);
  const reserved=new Set();
  for(const {city,order,targetLevel} of orders){
    if(targetLevel===levels[order.id]+1&&!reserved.has(order.id)){
      reserved.add(order.id);
      city.research={...order,targetLevel};
    }else{
      researchRefund(city,order.id,targetLevel,order.paidCosts,order.priceProfile);
      city.research=null;
    }
  }
  for(const city of cities)applySharedResearch(city,levels);
  campaign.sharedResearch=levels;
  return levels;
}
