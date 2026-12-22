import {cityWorldId} from "./axolotl-civilisation-world-navigation.mjs?v=production-cap-1";
import {worldCity} from "./axolotl-civilisation-world-map.mjs?v=production-cap-1";
import {cityLevel} from "./axolotl-civilisation-city-plots.mjs";
import {cityTransferMarch} from "./axolotl-civilisation-city-transfers.mjs?v=production-cap-1";

const byTransferDestination=(cities,id)=>cities.find(row=>(row.uid??cityWorldId(row))===id)?.label??"Former city";
export function collectSoloMarches(cities,{rivalMarches={},settlement,transport,incoming=[],rivals=[],at=0}={}){
  const outgoing=[],returning=[],arriving=[],byId=new Map();
  for(const city of cities??[]){
    const id=city.uid??cityWorldId(city);
    byId.set(String(id),city);
    const position=worldCity(city);
    const {state}=city, name=city.label??"Your city";
    const orders=[state?.expeditions?.march,rivalMarches?.[id],
      settlement&&String(settlement.origin)===String(id)?settlement:null,null,cityTransferMarch(transport,id,cities.map(row=>({...row,uid:row.uid??cityWorldId(row)})))];
    for(const [slot,order] of orders.entries()){
      if(!order)continue;
      const deadline=order.returnsAt??order.arrivesAt;
      if(!Number.isSafeInteger(deadline)||deadline<=at)continue;
      const route=order.route?{...order.route,fromX:order.route.fromX??position.x,fromY:order.route.fromY??position.y}:null;
      (order.returnsAt?returning:outgoing).push({...order,route,cityName:name,region:city.region,cityId:id,slot,
        ...(["transport","reinforce"].includes(order.kind)?{targetName:byTransferDestination(cities,order.destination)}:{}),
        id:"city-"+id+"-"+slot+"-"+order.arrivesAt});
    }
  }
  for(const order of incoming??[]){
    const city=byId.get(String(order?.cityId));
    if(!city||!Number.isSafeInteger(order.arrivesAt)||order.arrivesAt<=at||order.kind==="scout"||order.kind==="spy")continue;
    const level=Math.max(0,Math.min(10,cityLevel(city.state??{},"beaconTower")));
    const target=worldCity(city), attacker=rivals.find(row=>row.id===order.attacker);
    arriving.push({...order,cityName:city.label??"Your city",region:city.region,observerLevel:level,
      ...(level<5?{troops:{},support:{}}:{}),
      route:{toX:target.x,toY:target.y,...(attacker&&city.region===1?{fromX:attacker.x,fromY:attacker.y}:{})}});
  }
  const sorted=rows=>rows.sort((a,b)=>(a.returnsAt??a.arrivesAt)-(b.returnsAt??b.arrivesAt)||String(a.id).localeCompare(String(b.id)));
  return {outgoing:sorted(outgoing),returning:sorted(returning),incoming:sorted(arriving)};
}
