import {finishMarketplaceOrders,finishMarketplaceOrderNow,marketplaceLevel,marketplaceOffers,placeMarketplaceOrder,restoreMarketplace} from "../../script/axolotl-civilisation-marketplace.mjs";

const cityKey=uid=>"verified-solo:"+uid;
const key=place=>String(place.uid);
const empty=place=>restoreMarketplace(null,{cityKey:cityKey(place.uid),now:0});
const activeMarket=(progress,place)=>progress.markets[key(place)]??empty(place);

export function restoreVerifiedMarkets(saved,cities){
  return Object.fromEntries(cities.filter(place=>saved&&Object.hasOwn(saved,key(place)))
    .map(place=>[key(place),restoreMarketplace(saved[key(place)],{cityKey:cityKey(place.uid),now:0})]));
}

export function nextVerifiedMarketDelivery(progress,after){
  let next=Infinity;
  for(const place of progress.cities)for(const order of progress.markets[key(place)]?.orders??[]){
    if(order.arrivesAt>after)next=Math.min(next,order.arrivesAt);
  }
  return next;
}

export function deliverVerifiedMarket(progress,place,at){
  return finishMarketplaceOrders(progress.markets[key(place)],place.state,at);
}

export function orderVerifiedMarket(progress,place,args,at){
  const market=activeMarket(progress,place);
  const placed=placeMarketplaceOrder(market,place.state,args,at);
  if(placed.ok)progress.markets[key(place)]=market;
  return placed;
}

export function finishVerifiedMarketExpress(progress,place,id,at){
  if(!(progress.shopStock.tradeExpress>0))return {ok:false,reason:"You do not own a Trade Express item."};
  const market=activeMarket(progress,place),result=finishMarketplaceOrderNow(market,place.state,id,at);
  if(result.ok){progress.markets[key(place)]=market;progress.shopStock.tradeExpress--;}
  return result;
}
export function verifiedMarketView(progress,place,at){
  const market=activeMarket(progress,place), level=marketplaceLevel(place.state);
  return {level,offers:level?marketplaceOffers(market,at):[],orders:market.orders};
}
