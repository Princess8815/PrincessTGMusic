import {soloSpeed,soloMarchMillis} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {lootCapacity,marchCapacity} from "./axolotl-civilisation-expeditions.mjs?v=solo-speed-1";
import {marchFoodCost} from "./axolotl-civilisation-march-food.mjs";
import {MAX_STORAGE,resourceCap} from "./axolotl-civilisation-storage.mjs";
import {TROOPS,TROOP_BY_ID,TROOP_MAX,troopStats} from "./axolotl-civilisation-training.mjs";
import {worldCity,worldDistance,worldCoordinate,WORLD_SIZE} from "./axolotl-civilisation-world-map.mjs?v=solo-speed-1";
import {recallMarch} from "./axolotl-civilisation-march-recall.mjs";

export const TRANSFER_MATERIALS=["food","wood","stone","iron","gold"];
const whole=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max;
const cityId=value=>whole(value,Number.MAX_SAFE_INTEGER)&&value>0;
const time=value=>whole(value,8.64e15)&&value>0;
const sum=object=>Object.values(object).reduce((total,n)=>total+n,0);
function amounts(raw,keys,limit,{empty=false}={}){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  const pairs=Object.entries(raw);
  if(pairs.length>keys.length||pairs.some(([key,value])=>!keys.includes(key)||!whole(value,limit)))return null;
  const values=Object.fromEntries(pairs.filter(([,value])=>value>0));
  return empty||Object.keys(values).length?values:null;
}
export const transferCargo=(raw,options)=>amounts(raw,TRANSFER_MATERIALS,MAX_STORAGE,options);
export const transferTroops=raw=>amounts(raw,TROOPS.map(row=>row.id),TROOP_MAX);
export function restoreCityTransfers(raw){
  const seen=new Set(),orders=[];
  for(const entry of Array.isArray(raw?.orders)?raw.orders.slice(0,12):[]){
    const {origin,destination,route,arrivesAt,returnsAt}=entry??{};
    const troops=transferTroops(entry?.troops),cargo=transferCargo(entry?.cargo,{empty:returnsAt!==undefined});
    if(!cityId(origin)||!cityId(destination)||origin===destination||seen.has(origin)||!troops||!cargo||
      !route||!["fromX","fromY","toX","toY"].every(key=>worldCoordinate(route[key]))||!time(route.departedAt)||
      !whole(route.travelMs,8.64e15)||route.travelMs<1000||!time(arrivesAt)||route.departedAt+route.travelMs!==arrivesAt||
      returnsAt!==undefined&&(!time(returnsAt)||returnsAt<route.departedAt||returnsAt>arrivesAt+route.travelMs))continue;
    seen.add(origin);orders.push({kind:"transport",origin,destination,arrivesAt,
      ...(returnsAt===undefined?{}:{returnsAt}),...(entry.waiting===true&&returnsAt!==undefined?{waiting:true}:{}),
      route:{fromX:route.fromX,fromY:route.fromY,toX:route.toX,toY:route.toY,departedAt:route.departedAt,travelMs:route.travelMs},troops,cargo});
  }
  return {orders};
}
export function cityTransferQuote({origin,target,state,troops:rawTroops,cargo:rawCargo,orders=[]}){
  if(!origin||!target||origin.uid===target.uid)return {ok:false,reason:"Choose a different city you own."};
  if(orders.some(row=>row.origin===origin.uid))return {ok:false,reason:"Wait for this city’s previous transfer to return."};
  if(!marchCapacity(state))return {ok:false,reason:"Build a Rally Spot in the sending city first."};
  const troops=transferTroops(rawTroops);
  if(!troops)return {ok:false,reason:"Choose at least one troop."};
  if(Object.entries(troops).some(([id,n])=>n>(state.troops[id]??0)))return {ok:false,reason:"Not enough troops at the sending city."};
  if(sum(troops)>marchCapacity(state))return {ok:false,reason:"Too many troops for your Rally Spot."};
  const cargo=transferCargo(rawCargo),capacity=Math.floor(lootCapacity(state,troops));
  const from=worldCity(origin),to=worldCity(target);
  if(![from.x,from.y,to.x,to.y].every(worldCoordinate))return {ok:false,reason:"This city does not have a valid map location."};
  const distance=worldDistance(from,to)+(origin.region===target.region?0:WORLD_SIZE);
  const speed=Math.min(...Object.keys(troops).map(id=>troopStats(state,TROOP_BY_ID[id]).speed));
  const travelMs=soloMarchMillis(state,Math.max(1000,Math.ceil(distance*2400/speed)*1000)),foodCost=marchFoodCost(troops,travelMs);
  const info={capacity,travelMs,foodCost};
  if(!cargo)return {...info,ok:false,reason:"Enter a positive whole amount to transfer."};
  if(sum(cargo)>capacity)return {...info,ok:false,reason:"This army cannot carry that much cargo."};
  if(Object.entries(cargo).some(([id,n])=>n+(id==="food"?foodCost:0)>state.resources[id])||foodCost+(cargo.food??0)>state.resources.food)
    return {...info,ok:false,reason:"Not enough resources, including round-trip food rations."};
  return {...info,ok:true,troops,cargo,from,to};
}
export function startCityTransfer(transport,origin,target,state,raw,now){
  const q=cityTransferQuote({origin,target,state,orders:transport.orders,troops:raw?.troops,cargo:raw?.cargo});
  if(!q.ok)return q;
  if(!time(now)||!time(now+q.travelMs*2))return {ok:false,reason:"The transfer time is out of range."};
  for(const [id,n] of Object.entries(q.cargo))state.resources[id]=(Math.round(state.resources[id]*100)-n*100)/100;
  state.resources.food=(Math.round(state.resources.food*100)-q.foodCost*100)/100;
  for(const [id,n] of Object.entries(q.troops))state.troops[id]-=n;
  transport.orders.push({kind:"transport",origin:origin.uid,destination:target.uid,arrivesAt:now+q.travelMs,
    route:{fromX:q.from.x,fromY:q.from.y,toX:q.to.x,toY:q.to.y,departedAt:now,travelMs:q.travelMs},troops:q.troops,cargo:q.cargo});
  return q;
}
export function nextCityTransfer(transport,now){
  return Math.min(Infinity,...transport.orders.filter(row=>!row.waiting).map(row=>Math.max(now,row.returnsAt??row.arrivesAt)));
}
function acceptCargo(state,cargo,returning=false){
  const left={};
  for(const [id,n] of Object.entries(cargo)){
    const cap=returning&&state.classicResources?MAX_STORAGE:resourceCap(state,id);
    const stock=Math.round(state.resources[id]*100);
    const delivered=Math.min(n,Math.max(0,Math.floor((cap*100-stock)/100)));
    state.resources[id]=(stock+delivered*100)/100;
    if(n>delivered)left[id]=n-delivered;
  }
  return left;
}
export function advanceCityTransfers(transport,now,getCity,ownsCity=()=>true){
  let changed=false;
  transport.orders=transport.orders.filter(order=>{
    if(!ownsCity(order.origin)){changed=true;return false;}
    if(!order.returnsAt&&order.arrivesAt<=now){
      const target=getCity(order.destination,order.arrivesAt);
      if(target)order.cargo=acceptCargo(target,order.cargo);
      order.returnsAt=order.arrivesAt+order.route.travelMs;changed=true;
    }
    if(order.returnsAt===undefined||order.returnsAt>now)return true;
    const source=getCity(order.origin,order.returnsAt);
    if(!source){changed=true;return false;}
    if(Object.entries(order.troops).some(([id,n])=>n+(source.troops[id]??0)>TROOP_MAX)||
      Object.entries(order.cargo).some(([id,n])=>n+(source.resources[id]??0)>(source.classicResources?MAX_STORAGE:resourceCap(source,id)))){
      if(!order.waiting){order.waiting=true;changed=true;}return true;
    }
    acceptCargo(source,order.cargo,true);
    for(const [id,n] of Object.entries(order.troops))source.troops[id]=(source.troops[id]??0)+n;
    changed=true;return false;
  });
  return changed;
}
export function recallCityTransfer(transport,origin,arrival,now){
  const row=transport.orders.find(order=>order.origin===origin&&order.arrivesAt===arrival);
  return !!row&&recallMarch(row,now);
}
export function cityTransferInvolves(transport,id){
  return (transport?.orders??[]).some(row=>row.origin===id||row.returnsAt===undefined&&row.destination===id);
}
export function cityTransferMarch(transport,origin,cities=[]){
  const row=transport?.orders?.find(order=>order.origin===origin&&!order.waiting);
  return row?{...row,name:"Resource transfer · "+(cities.find(city=>(city.uid??city.id)===row.destination)?.label??"Former city")}:null;
}
