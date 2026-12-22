import {soloMarchMillis} from "./axolotl-civilisation-solo-speed.mjs?v=1";
import {lootCapacity,marchCapacity} from "./axolotl-civilisation-expeditions.mjs?v=solo-speed-1";
import {marchFoodCost,spendMarchFood} from "./axolotl-civilisation-march-food.mjs";
import {MAX_STORAGE,resourceCap} from "./axolotl-civilisation-storage.mjs";
import {TROOPS,TROOP_BY_ID,TROOP_MAX,troopStats} from "./axolotl-civilisation-training.mjs";
import {worldCity,worldDistance,worldCoordinate,WORLD_SIZE} from "./axolotl-civilisation-world-map.mjs?v=solo-speed-1";
import {recallMarch,recallWindow} from "./axolotl-civilisation-march-recall.mjs";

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
    const {origin,destination,route,arrivesAt,returnsAt,returnDepartedAt}=entry??{}, kind=entry?.kind==="reinforce"?"reinforce":"transport";
    const troops=transferTroops(entry?.troops),cargo=transferCargo(entry?.cargo,{empty:kind==="reinforce"||returnsAt!==undefined});
    if(!cityId(origin)||!cityId(destination)||origin===destination||seen.has(origin)||!troops||!cargo||
      !route||!["fromX","fromY","toX","toY"].every(key=>worldCoordinate(route[key]))||!time(route.departedAt)||
      !whole(route.travelMs,8.64e15)||route.travelMs<1000||!time(arrivesAt)||route.departedAt+route.travelMs!==arrivesAt||
      returnsAt!==undefined&&(!time(returnsAt)||returnsAt<route.departedAt||(!time(returnDepartedAt)&&returnsAt>arrivesAt+route.travelMs)||time(returnDepartedAt)&&(kind!=="reinforce"||returnDepartedAt<arrivesAt||returnsAt!==returnDepartedAt+route.travelMs)))continue;
    seen.add(origin);orders.push({kind,origin,destination,arrivesAt,
      ...(returnsAt===undefined?{}:{returnsAt}),...(kind==="reinforce"&&time(returnDepartedAt)&&returnsAt===returnDepartedAt+route.travelMs?{returnDepartedAt}:{}),...(kind==="reinforce"&&entry.awaitingRations===true&&returnsAt===undefined?{awaitingRations:true,waiting:true}:entry.waiting===true&&returnsAt!==undefined?{waiting:true}:{}),
      route:{fromX:route.fromX,fromY:route.fromY,toX:route.toX,toY:route.toY,departedAt:route.departedAt,travelMs:route.travelMs},troops,cargo});
  }
  return {orders};
}
export function cityTransferQuote({origin,target,state,troops:rawTroops,cargo:rawCargo,kind="transport",orders=[]}){
  if(!origin||!target||origin.uid===target.uid)return {ok:false,reason:"Choose a different city you own."};
  if(orders.some(row=>row.origin===origin.uid))return {ok:false,reason:"Wait for this city’s previous city shipment to finish."};
  if(!marchCapacity(state))return {ok:false,reason:"Build a Rally Spot in the sending city first."};
  const troops=transferTroops(rawTroops);
  if(!troops)return {ok:false,reason:"Choose at least one troop."};
  if(Object.entries(troops).some(([id,n])=>n>(state.troops[id]??0)))return {ok:false,reason:"Not enough troops at the sending city."};
  if(sum(troops)>marchCapacity(state))return {ok:false,reason:"Too many troops for your Rally Spot."};
  if(!["transport","reinforce"].includes(kind))return {ok:false,reason:"Choose Transfer or Reinforce."};
  const cargo=transferCargo(rawCargo,{empty:kind==="reinforce"}),carryingCapacity=Math.floor(lootCapacity(state,troops));
  const from=worldCity(origin),to=worldCity(target);
  if(![from.x,from.y,to.x,to.y].every(worldCoordinate))return {ok:false,reason:"This city does not have a valid map location."};
  const distance=worldDistance(from,to)+(origin.region===target.region?0:WORLD_SIZE);
  const speed=Math.min(...Object.keys(troops).map(id=>troopStats(state,TROOP_BY_ID[id]).speed));
  const travelMs=soloMarchMillis(state,Math.max(1000,Math.ceil(distance*2400/speed)*1000)),foodCost=marchFoodCost(troops,travelMs,kind==="reinforce"?0:travelMs);
  const capacity=Math.max(0,carryingCapacity-foodCost),info={kind,capacity,carryingCapacity,travelMs,foodCost};
  if(foodCost>carryingCapacity)return {...info,ok:false,reason:"These troops cannot carry their required food rations."};
  if(foodCost>state.resources.food)return {...info,ok:false,reason:"Not enough food for travel rations."};
  if(!cargo)return {...info,ok:false,reason:"Enter valid whole amounts of cargo (Transfer requires some cargo)."};
  if(sum(cargo)>capacity)return {...info,ok:false,reason:"Cargo exceeds carrying capacity after reserving food rations."};
  if(Object.entries(cargo).some(([id,n])=>n+(id==="food"?foodCost:0)>state.resources[id])||foodCost+(cargo.food??0)>state.resources.food)
    return {...info,ok:false,reason:"Not enough resources, including travel food rations."};
  return {...info,ok:true,troops,cargo,from,to};
}
export function startCityTransfer(transport,origin,target,state,raw,now){
  const q=cityTransferQuote({origin,target,state,orders:transport.orders,troops:raw?.troops,cargo:raw?.cargo,kind:raw?.kind??"transport"});
  if(!q.ok)return q;
  if(!time(now)||!time(now+q.travelMs*2))return {ok:false,reason:"The transfer time is out of range."};
  for(const [id,n] of Object.entries(q.cargo))state.resources[id]=(Math.round(state.resources[id]*100)-n*100)/100;
  state.resources.food=(Math.round(state.resources.food*100)-q.foodCost*100)/100;
  for(const [id,n] of Object.entries(q.troops))state.troops[id]-=n;
  transport.orders.push({kind:q.kind,origin:origin.uid,destination:target.uid,arrivesAt:now+q.travelMs,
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
function fits(state,order,returning=false){
  return !!state&&Object.entries(order.troops).every(([id,n])=>n+(state.troops[id]??0)<=TROOP_MAX)&&
    Object.entries(order.cargo).every(([id,n])=>n+(state.resources[id]??0)<=(returning&&state.classicResources?MAX_STORAGE:resourceCap(state,id)));
}
function stationTroops(state,troops){for(const [id,n] of Object.entries(troops))state.troops[id]=(state.troops[id]??0)+n;}
export function advanceCityTransfers(transport,now,getCity,ownsCity=()=>true){
  let changed=false;
  transport.orders=transport.orders.filter(order=>{
    if(!ownsCity(order.origin)){changed=true;return false;}
    if(!order.returnsAt&&order.arrivesAt<=now){
      if(order.kind==="reinforce"){
        if(!order.awaitingRations){
          const target=ownsCity(order.destination)?getCity(order.destination,order.arrivesAt):null;
          if(fits(target,order)){acceptCargo(target,order.cargo);stationTroops(target,order.troops);changed=true;return false;}
          // No room or city lost: do not partially deliver and do not return on free food.
          order.awaitingRations=true;order.waiting=true;changed=true;
        }
        const source=getCity(order.origin,now);
        if(!spendMarchFood(source,marchFoodCost(order.troops,order.route.travelMs,0)))return true;
        delete order.awaitingRations;delete order.waiting;
        order.returnDepartedAt=now;order.returnsAt=now+order.route.travelMs;changed=true;
      }else{
        const target=getCity(order.destination,order.arrivesAt);
        if(target)order.cargo=acceptCargo(target,order.cargo);
        order.returnsAt=order.arrivesAt+order.route.travelMs;changed=true;
      }
    }
    if(order.returnsAt===undefined||order.returnsAt>now)return true;
    const source=getCity(order.origin,order.returnsAt);
    if(!source){changed=true;return false;}
    if(!fits(source,order,true)){
      if(!order.waiting){order.waiting=true;changed=true;}return true;
    }
    acceptCargo(source,order.cargo,true);
    stationTroops(source,order.troops);
    changed=true;return false;
  });
  return changed;
}
export function recallCityTransfer(transport,origin,arrival,now,state){
  const row=transport.orders.find(order=>order.origin===origin&&order.arrivesAt===arrival);
  if(!row)return false;
  if(row.kind==="reinforce"){
    const schedule=recallWindow(row,now);
    if(!schedule)return false;
    const elapsed=now-row.route.departedAt;
    const extra=Math.max(0,marchFoodCost(row.troops,elapsed)-marchFoodCost(row.troops,row.route.travelMs,0));
    if(extra&&!spendMarchFood(state,extra))return false;
  }
  return recallMarch(row,now);
}
export function cityTransferInvolves(transport,id){
  return (transport?.orders??[]).some(row=>row.origin===id||row.returnsAt===undefined&&row.destination===id);
}
export function cityTransferMarch(transport,origin,cities=[]){
  const row=transport?.orders?.find(order=>order.origin===origin&&!order.waiting);
  return row?{...row,name:(row.kind==="reinforce"?"Reinforcement":"Resource transfer")+" · "+(cities.find(city=>(city.uid??city.id)===row.destination)?.label??"Former city")}:null;
}
