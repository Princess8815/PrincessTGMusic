import test from "node:test";
import assert from "node:assert/strict";
import {MAX_STORAGE} from "../script/axolotl-civilisation-storage.mjs";
import {MARKET_DELIVERY_MS,MARKET_ROTATION_MS,MARKET_ORDER_CAP,restoreMarketplace,marketplaceOffers,
 quoteMarketplaceOrder,placeMarketplaceOrder,finishMarketplaceOrders,finishMarketplaceOrderNow}
 from "../script/axolotl-civilisation-marketplace.mjs";
const at=3_600_010;
const city=(level=2)=>({city:{levels:{marketplace:level}},resources:{food:100000,wood:100000,stone:100000,iron:100000,gold:100000}});
const market=()=>restoreMarketplace(null,{cityKey:"city-test",now:at});
const offer=(m,side,resource,now=at)=>marketplaceOffers(m,now).find(row=>row.side===side&&row.resource===resource);

test("markets post both directions for all four resources, rotate, and do not refill on reload",()=>{
 const m=market(),state=city(),offers=marketplaceOffers(m,at);
 assert.equal(offers.length,8);
 const row=offer(m,"buy","wood");
 assert.ok(row.unitGold>offer(m,"sell","wood").unitGold);
 const sent=placeMarketplaceOrder(m,state,{offerId:row.id,quantity:100},at);
 assert.ok(sent.ok);
 const restored=restoreMarketplace(JSON.parse(JSON.stringify(m)),{cityKey:m.cityKey,now:at+10});
 assert.equal(offer(restored,"buy","wood",at+10).stock,row.stock-100);
 assert.deepEqual(restored.orders,m.orders);
 const refreshed=offer(restored,"buy","wood",at+MARKET_ROTATION_MS);
 assert.notEqual(refreshed.id,row.id);
 assert.match(quoteMarketplaceOrder(restored,state,{offerId:row.id,quantity:1},at+MARKET_ROTATION_MS).reason,/expired/);
});

test("buy and sell reserve payment now and only deliver after 30 minutes, including offline",()=>{
 const m=market(),state=city(),quantity=73;
 const initial={...state.resources}, buyOffer=offer(m,"buy","food"), sellOffer=offer(m,"sell","iron");
 const buy=placeMarketplaceOrder(m,state,{offerId:buyOffer.id,quantity},at);
 const sell=placeMarketplaceOrder(m,state,{offerId:sellOffer.id,quantity},at);
 assert.ok(buy.ok&&sell.ok);
 assert.notEqual(buy.order.id,sell.order.id);
 assert.equal(state.resources.gold,Math.round((initial.gold-buy.gold)*100)/100);
 assert.equal(state.resources.iron,initial.iron-quantity);
 assert.equal(state.resources.food,initial.food);
 assert.equal(buy.order.arrivesAt,at+MARKET_DELIVERY_MS);
 assert.equal(sell.order.arrivesAt,at+MARKET_DELIVERY_MS);
 const restored=restoreMarketplace(JSON.parse(JSON.stringify(m)),{cityKey:m.cityKey,now:at+MARKET_DELIVERY_MS+40});
 assert.deepEqual(finishMarketplaceOrders(restored,state,at+MARKET_DELIVERY_MS-1),[]);
 const completed=finishMarketplaceOrders(restored,state,at+3*MARKET_ROTATION_MS);
 assert.deepEqual(completed.map(o=>o.deliveryResource),["food","gold"]);
 assert.equal(state.resources.food,initial.food+quantity);
 assert.equal(state.resources.gold,Math.round((initial.gold-buy.gold+sell.gold)*100)/100);
 assert.ok(completed.every(o=>o.completedAt===at+MARKET_DELIVERY_MS));
 assert.deepEqual(finishMarketplaceOrders(restored,state,at+4*MARKET_ROTATION_MS),[]);
});

test("building levels gate concurrent orders; invalid requests never debit assets",()=>{
 const m=market(),state=city(0), food=offer(m,"buy","food"), wood=offer(m,"sell","wood");
 assert.match(placeMarketplaceOrder(m,state,{offerId:food.id,quantity:1},at).reason,/Build a Marketplace/);
 state.city.levels.marketplace=1;
 const original={...state.resources};
 assert.equal(placeMarketplaceOrder(m,state,{offerId:food.id,quantity:MARKET_ORDER_CAP+1},at).ok,false);
 assert.equal(placeMarketplaceOrder(m,state,{offerId:food.id,quantity:food.stock+1},at).ok,false);
 assert.deepEqual(state.resources,original);
 const order=placeMarketplaceOrder(m,state,{offerId:food.id,quantity:1},at);
 assert.ok(order.ok);
 assert.match(placeMarketplaceOrder(m,state,{offerId:wood.id,quantity:1},at).reason,/shipment slots/);
 state.city.levels.marketplace=2;
 assert.ok(placeMarketplaceOrder(m,state,{offerId:wood.id,quantity:1},at).ok);
});
test("an instant delivery uses its exact order only, and cannot double deliver",()=>{
 const m=market(),state=city();
 const a=placeMarketplaceOrder(m,state,{offerId:offer(m,"buy","stone").id,quantity:11},at).order;
 const b=placeMarketplaceOrder(m,state,{offerId:offer(m,"buy","iron").id,quantity:14},at).order;
 const paidGold=state.resources.gold;
 const used=finishMarketplaceOrderNow(m,state,b.id,at+100);
 assert.ok(used.ok);assert.equal(used.order.id,b.id);assert.equal(used.order.completedAt,at+100);
 assert.equal(state.resources.gold,paidGold);
 assert.equal(state.resources.iron,100014);assert.equal(state.resources.stone,100000);
 assert.deepEqual(m.orders.map(o=>o.id),[a.id]);
 assert.equal(finishMarketplaceOrderNow(m,state,b.id,at+200).ok,false);
 assert.equal(finishMarketplaceOrderNow(m,state,a.id,at+MARKET_DELIVERY_MS).ok,false);
 assert.deepEqual(finishMarketplaceOrders(m,state,at+MARKET_DELIVERY_MS).map(o=>o.id),[a.id]);
});
test("absolute cap is honored without silently throwing away a paid delivery",()=>{
 const m=market(),state=city(),food=offer(m,"buy","food");
 state.resources.food=MAX_STORAGE-5;
 assert.equal(placeMarketplaceOrder(m,state,{offerId:food.id,quantity:6},at).ok,false);
 const order=placeMarketplaceOrder(m,state,{offerId:food.id,quantity:5},at).order;
 state.resources.food=MAX_STORAGE-2;
 assert.equal(finishMarketplaceOrderNow(m,state,order.id,at+1).ok,false);
 assert.equal(order.remainingCents,500);
 assert.deepEqual(finishMarketplaceOrders(m,state,at+MARKET_DELIVERY_MS),[]);
 assert.equal(state.resources.food,MAX_STORAGE-2);
 assert.equal(order.remainingCents,500);
 const restored=restoreMarketplace(JSON.parse(JSON.stringify(m)),{cityKey:m.cityKey,now:at+MARKET_DELIVERY_MS});
 state.resources.food-=4;
 assert.equal(finishMarketplaceOrders(restored,state,at+MARKET_DELIVERY_MS+1).length,1);
 assert.equal(state.resources.food,MAX_STORAGE-1);
});

