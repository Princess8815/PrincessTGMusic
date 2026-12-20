// An outgoing army walks the same distance back. The order's original ETA
// remains intact for save validation; no battle, loot or scout report is made.
export function recallWindow(order,at,fallback=0){
  if(!order||order.returnsAt!==undefined||!Number.isSafeInteger(at)||at<0||
     !Number.isSafeInteger(order.arrivesAt)||at>=order.arrivesAt)return null;
  const duration=order.route?.travelMs??order.travelMs??fallback;
  const departure=order.route?.departedAt??order.departedAt??(order.arrivesAt-duration);
  if(!Number.isSafeInteger(duration)||duration<=0||!Number.isSafeInteger(departure)||
     departure<0||at<departure||departure+duration!==order.arrivesAt)return null;
  return {recalledAt:at,returnsAt:at+(at-departure)};
}
export function recalledReturn(order,fallback=0){
  const schedule=recallWindow({...order,returnsAt:undefined},order?.recalledAt,fallback);
  return schedule&&schedule.returnsAt===order.returnsAt?schedule:null;
}
export function recallMarch(order,at,fallback=0){
  const schedule=recallWindow(order,at,fallback);
  if(!schedule)return false;
  Object.assign(order,schedule);
  return true;
}
