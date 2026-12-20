import {MAX_STORAGE} from "./axolotl-civilisation-storage.mjs?v=classic-parity-1";

export const MARKET_DELIVERY_MS=30*60_000;
export const MARKET_ROTATION_MS=60*60_000;
// Civilisation balancing cap; not an asserted Classic Evony order limit.
export const MARKET_ORDER_CAP=100_000;
export const MARKET_RESOURCES=Object.freeze(["food","wood","stone","iron"]);
const MARKET_SIDES=["buy","sell"];
const merchants=["Marshwatch","Riverwatch","Reedguard","Stonefin","Starford","Willowgate","Goldfin","Tidehollow"];
const ceilings={food:85_000,wood:70_000,stone:50_000,iron:42_000};
const baseGold={food:34,wood:50,stone:42,iron:75};
const MAX_CENTS=Math.round(MAX_STORAGE*100);
const MAX_EPOCH=Math.floor(Number.MAX_SAFE_INTEGER/MARKET_ROTATION_MS)-1;
const str=(value,max)=>typeof value==="string"?value.trim().slice(0,max):"";
const timestamp=(value,fallback=0)=>Number.isSafeInteger(value)&&value>=0?value:fallback;
const integer=(value,min,max,fallback=min)=>Number.isSafeInteger(value)?Math.max(min,Math.min(max,value)):fallback;
const epochAt=now=>Math.min(MAX_EPOCH,Math.floor(timestamp(now)/MARKET_ROTATION_MS));
const cents=value=>Number.isFinite(value)?Math.round(Math.max(0,Math.min(MAX_STORAGE,value))*100):0;
const balance=(state,id)=>cents(state?.resources?.[id]);
const writeBalance=(state,id,n)=>{state.resources[id]=Math.min(MAX_CENTS,Math.max(0,n))/100;};
function stableHash(label){
  let h=2166136261;
  for(const c of label)h=Math.imul(h^c.codePointAt(0),16777619);
  return ((h^(h>>>16))>>>0);
}
const marketKey=value=>str(typeof value==="number"?String(value):value,100)||"capital";
const keyId=key=>stableHash(key).toString(36);
const orderId=(market,seq)=>"market-"+keyId(market.cityKey)+"-"+seq;
const offerId=(market,epoch,side,resource)=>"offer-"+keyId(market.cityKey)+"-"+epoch+"-"+side+"-"+resource;
const validSide=side=>MARKET_SIDES.includes(side);
const validResource=resource=>MARKET_RESOURCES.includes(resource);
const lane=(side,resource)=>side+"-"+resource;
const currentEpoch=(market,now)=>Math.max(epochAt(now),market.epoch);
export const marketplaceLevel=state=>integer(state?.city?.levels?.marketplace??state?.buildings?.marketplace,0,10);

function restoreOrder(row,market){
 const {id,seq,side,resource,placedAt,arrivesAt,quantity,unitCents}=row??{};
 if(!Number.isSafeInteger(seq)||seq<1||seq>=Number.MAX_SAFE_INTEGER||id!==orderId(market,seq)||
    !validSide(side)||!validResource(resource)||!Number.isSafeInteger(placedAt)||placedAt<0||
    !Number.isSafeInteger(arrivesAt)||arrivesAt<placedAt||arrivesAt>placedAt+MARKET_DELIVERY_MS||
    !Number.isSafeInteger(quantity)||quantity<1||quantity>MARKET_ORDER_CAP||!Number.isSafeInteger(unitCents)||unitCents<1||unitCents>1000)return null;
 const total=quantity*unitCents, deliveryCents=side==="buy"?quantity*100:total;
 const remainingCents=integer(row.remainingCents,0,deliveryCents,deliveryCents);
 if(!remainingCents||!merchants.includes(row.merchant))return null;
 return {id,seq,side,resource,placedAt,arrivesAt,quantity,unitCents,remainingCents,unitGold:unitCents/100,gold:total/100,merchant:row.merchant};
}

export function restoreMarketplace(raw,{cityKey,now=Date.now()}={}){
 const current=epochAt(now), epoch=Math.max(current,integer(raw?.epoch,0,MAX_EPOCH,current));
 const market={cityKey:marketKey(cityKey??raw?.cityKey),epoch,spent:{},serial:integer(raw?.serial,0,Number.MAX_SAFE_INTEGER-2),orders:[]};
 if(raw?.epoch===epoch)for(const side of MARKET_SIDES)for(const resource of MARKET_RESOURCES){
   const k=lane(side,resource),n=integer(raw?.spent?.[k],0,MARKET_ORDER_CAP);
   if(n)market.spent[k]=n;
 }
 const seen=new Set();
 for(const row of (Array.isArray(raw?.orders)?raw.orders:[]).slice(0,20)){
   const order=restoreOrder(row,market);
   if(!order||seen.has(order.id)||market.orders.length>=10)continue;
   seen.add(order.id);
   market.orders.push(order);
   market.serial=Math.max(market.serial,order.seq);
 }
 return market;
}

export function marketplaceOffers(market,now=Date.now()){
 const epoch=currentEpoch(market,now),expiresAt=(epoch+1)*MARKET_ROTATION_MS;
 return MARKET_RESOURCES.flatMap(resource=>MARKET_SIDES.map(side=>{
   const a=stableHash([market.cityKey,epoch,resource].join(":")), b=stableHash([a,side].join(":"));
   const baseline=Math.round(baseGold[resource]*(80+(a%41))/100);
   const unitCents=side==="buy"?Math.ceil(baseline*1.24):Math.max(1,Math.floor(baseline*.80));
   const offered=Math.floor(ceilings[resource]*(40+(b%61))/100);
   const used=market.epoch===epoch?market.spent[lane(side,resource)]??0:0;
   return {id:offerId(market,epoch,side,resource),side,resource,merchant:merchants[b%merchants.length],unitGold:unitCents/100,
     unitCents,stock:Math.max(0,offered-used),expiresAt,epoch};
 }));
}

export function quoteMarketplaceOrder(market,state,request,now=Date.now()){
 const level=marketplaceLevel(state), quantity=request?.quantity, used=market?.orders?.length??0;
 const fail=reason=>({ok:false,allowed:false,reason,level,used});
 if(!market||!state?.resources||!level)return fail("Build a Marketplace to trade.");
 if(used>=level)return fail("All Marketplace shipment slots are in use.");
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>MARKET_ORDER_CAP)
   return fail("Enter a whole amount from 1 to "+MARKET_ORDER_CAP.toLocaleString("en-US")+".");
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(now+MARKET_DELIVERY_MS)||!Number.isSafeInteger(market.serial+1)||market.serial>=Number.MAX_SAFE_INTEGER-1)
   return fail("This shipment cannot be scheduled.");
 const offer=marketplaceOffers(market,now).find(row=>row.id===request?.offerId);
 if(!offer)return fail("That offer expired. Choose a current offer.");
 if(quantity>offer.stock)return fail("The merchant only has room for "+offer.stock.toLocaleString("en-US")+".");
 const goldCents=quantity*offer.unitCents, pay=offer.side==="buy"?"gold":offer.resource;
 const payCents=offer.side==="buy"?goldCents:quantity*100;
 if(balance(state,pay)<payCents)return fail(pay==="gold"?"Not enough Gold.":"Not enough "+pay+".");
 const deliveryResource=offer.side==="buy"?offer.resource:"gold";
 const deliveryCents=offer.side==="buy"?quantity*100:goldCents;
 const promised=market.orders.reduce((n,order)=>n+(toResource(order)===deliveryResource?order.remainingCents:0),0);
 if(balance(state,deliveryResource)+promised+deliveryCents>MAX_CENTS)return fail("That delivery would exceed the absolute resource limit.");
 return {ok:true,allowed:true,reason:"",level,used,offer,quantity,gold:goldCents/100,pay,payCents,
   deliveryResource,deliveryAmount:deliveryCents/100,deliveryCents,arrivesAt:now+MARKET_DELIVERY_MS};
}

export function placeMarketplaceOrder(market,state,request,now=Date.now()){
 const quote=quoteMarketplaceOrder(market,state,request,now);
 if(!quote.ok)return quote;
 const {offer,quantity,gold,pay,payCents,deliveryCents,arrivesAt}=quote;
 if(market.epoch!==offer.epoch){market.epoch=offer.epoch;market.spent={};}
 const k=lane(offer.side,offer.resource), seq=market.serial+1;
 const order={id:orderId(market,seq),seq,side:offer.side,resource:offer.resource,placedAt:now,arrivesAt,
   quantity,unitCents:offer.unitCents,remainingCents:deliveryCents,unitGold:offer.unitGold,gold,merchant:offer.merchant};
 writeBalance(state,pay,balance(state,pay)-payCents);
 market.spent[k]=(market.spent[k]??0)+quantity;
 market.serial=seq;
 market.orders.push(order);
 return {...quote,order};
}

const toResource=order=>order.side==="buy"?order.resource:"gold";
function completeShipment(market,state,order,now,instant=false){
 const id=toResource(order), current=balance(state,id);
 // Never drop any paid goods at the absolute integer ceiling. A shipment
 // waits intact until the full credit fits, including after offline replay.
 if(order.remainingCents>MAX_CENTS-current)return null;
 writeBalance(state,id,current+order.remainingCents);
 order.remainingCents=0;
 const index=market.orders.indexOf(order);
 if(index<0)return null;
 market.orders.splice(index,1);
 return {...order,arrivesAt:instant?now:order.arrivesAt,completedAt:instant?now:order.arrivesAt,
   deliveryResource:id,deliveryAmount:order.side==="buy"?order.quantity:order.gold};
}

export function finishMarketplaceOrders(market,state,now=Date.now()){
 if(!market||!state?.resources||!Number.isSafeInteger(now)||now<0)return [];
 const due=market.orders.filter(order=>order.arrivesAt<=now).sort((a,b)=>a.arrivesAt-b.arrivesAt||a.seq-b.seq);
 return due.map(order=>completeShipment(market,state,order,now)).filter(Boolean);
}
export function finishMarketplaceOrderNow(market,state,id,now=Date.now()){
 const order=market?.orders?.find(row=>row.id===id);
 if(!order||!state?.resources||!Number.isSafeInteger(now)||now<order.placedAt)
   return {ok:false,reason:"That shipment is no longer in transit."};
 if(order.arrivesAt<=now)return {ok:false,reason:"That shipment is already due to arrive."};
 const completed=completeShipment(market,state,order,now,true);
 return completed?{ok:true,order:completed,completed:[completed]}:{ok:false,reason:"Make room below the absolute resource limit first."};
}
