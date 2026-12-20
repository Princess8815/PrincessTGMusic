import test from "node:test";
import assert from "node:assert/strict";
import {MARKET_DELIVERY_MS,MARKET_ROTATION_MS} from "../../../script/axolotl-civilisation-marketplace.mjs";
import {resourceCap} from "../../../script/axolotl-civilisation-core.mjs";
import {verifiedWithStorage} from "../civilisation-verified.mjs";

const root="projects/fixture/databases/(default)/documents", path="civilisationVerified/alice";
const START=MARKET_ROTATION_MS*480_000+1000;
const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
function fixture(){
 const docs=new Map([["users/alice",{updateTime:"account",fields:{status:{stringValue:"active"}}}]]);
 let now=START, version=0;
 const read=async path=>structuredClone(docs.get(path)??null);
 const commit=async writes=>{
  for(const write of writes){
   const doc=docs.get((write.verify??write.update.name).slice(root.length+1)), expect=write.currentDocument;
   if(expect.exists===false?doc:doc?.updateTime!==expect.updateTime)return false;
  }
  for(const {update} of writes)if(update)docs.set(update.name.slice(root.length+1),{updateTime:String(++version),fields:structuredClone(update.fields)});
  return true;
 };
 const call=input=>verifiedWithStorage({read,commit,root,uid:"alice",input,clock:()=>now});
 const load=async()=>(await call({action:"verified-read"})).campaign;
 const cmd=async(revision,n,command,args={})=>(await call({action:"verified-command",revision,requestId:id(n),command,args})).campaign;
 const seed=(level,express=0)=>{
  // Test-only privileged setup. There is no command that accepts such a snapshot.
  const field=docs.get(path).fields.payload, row=JSON.parse(field.stringValue);
  row.city.city.levels.marketplace=level;
  row.city.resources.gold=2000;
  row.city.resources.wood=170;
  row.shopStock={tradeExpress:express};
  field.stringValue=JSON.stringify(row);
 };
 return {load,cmd,seed,move:ms=>now+=ms,start:async()=>(await call({action:"verified-start",difficulty:"peaceful"})).campaign};
}

test("verified trade requires a Marketplace, spends once, respects slots, and pays the exact server-priced shipment",async()=>{
 const f=fixture(), start=await f.start();
 assert.equal(start.market.level,0);
 assert.deepEqual(start.market.offers,[]);
 await assert.rejects(f.cmd(1,1,"marketOrder",{offerId:"offer-abcd-1-buy-wood",quantity:1}),{status:409,message:/Build a Marketplace/});
 f.seed(1);
 const before=await f.load(), offer=before.market.offers.find(row=>row.side==="sell"&&row.resource==="wood");
 assert.ok(offer);
 const args={offerId:offer.id,quantity:50};
 await assert.rejects(f.cmd(1,1,"marketOrder",{...args,price:100_000}),{status:400});
 await assert.rejects(f.cmd(1,1,"marketOrder",{...args,quantity:0}),{status:400});
 const order=await f.cmd(before.revision,2,"marketOrder",args);
 assert.equal(order.market.orders.length,1);
 assert.equal(order.market.orders[0].arrivesAt,START+MARKET_DELIVERY_MS);
 assert.equal(order.market.orders[0].gold,offer.unitCents*50/100);
 assert.equal(order.market.offers.find(o=>o.id===offer.id).stock,offer.stock-50);
 assert.equal(order.city.resources.wood,before.city.resources.wood-50);
 assert.equal(order.city.resources.gold,before.city.resources.gold);
 const retry=await f.cmd(before.revision,2,"marketOrder",args);
 assert.equal(retry.revision,order.revision);
 assert.deepEqual(retry.market.orders,order.market.orders);
 await assert.rejects(f.cmd(order.revision,3,"marketOrder",args),{status:409,message:/shipment slots/});
 f.move(MARKET_DELIVERY_MS-1);
 assert.equal((await f.load()).market.orders.length,1);
 f.move(1);
 const delivered=await f.load();
 assert.equal(delivered.market.orders.length,0);
 assert.equal(delivered.city.resources.gold,before.city.resources.gold+offer.unitCents*50/100);
 assert.equal((await f.load()).city.resources.gold,delivered.city.resources.gold);
 const advanced=await f.cmd(delivered.revision,4,"tax",{rate:1});
 assert.equal(advanced.market.orders.length,0);
 assert.equal((await f.load()).city.resources.gold,delivered.city.resources.gold);
});

test("buy orders use server game time; paused orders wait and expired offers cannot be replayed",async()=>{
 const f=fixture();await f.start();f.seed(1);
 const before=await f.load(), offer=before.market.offers.find(row=>row.side==="buy"&&row.resource==="iron");
 const order=await f.cmd(before.revision,1,"marketOrder",{offerId:offer.id,quantity:10});
 assert.equal(order.city.resources.gold,before.city.resources.gold-offer.unitCents/10);
 const paused=await f.cmd(order.revision,2,"pause");
 f.move(2*MARKET_ROTATION_MS);
 const stillPaused=await f.load();
 assert.equal(stillPaused.gameNow,paused.gameNow);
 assert.equal(stillPaused.market.orders.length,1);
 await f.cmd(paused.revision,3,"resume");
 f.move(MARKET_ROTATION_MS);
 const delivered=await f.load();
 assert.equal(delivered.market.orders.length,0);
 assert.equal(delivered.city.resources.iron,Math.max(resourceCap(delivered.city,"iron"),before.city.resources.iron)+10);
 await assert.rejects(f.cmd(delivered.revision,4,"marketOrder",{offerId:offer.id,quantity:10}),{status:409,message:/expired/});
 await assert.rejects(f.cmd(delivered.revision,5,"marketExpress",{orderId:order.market.orders[0].id}),{status:400});
});

test("Trade Express consumes an owned item once and uses the existing shipment",async()=>{
 const f=fixture();await f.start();f.seed(1,1);
 const before=await f.load(), offer=before.market.offers.find(row=>row.side==="buy"&&row.resource==="iron");
 const bought=await f.cmd(before.revision,602,"marketOrder",{offerId:offer.id,quantity:4});
 await assert.rejects(f.cmd(bought.revision,603,"tradeExpress",{id:"market-wrong"}),{status:409});
 assert.equal((await f.load()).shopStock.tradeExpress,1);
 const id=bought.market.orders[0].id;
 const done=await f.cmd(bought.revision,604,"tradeExpress",{id});
 assert.equal(done.market.orders.length,0);assert.equal(done.shopStock.tradeExpress,0);
 assert.equal(done.city.resources.iron,before.city.resources.iron+4);
 assert.equal((await f.cmd(bought.revision,604,"tradeExpress",{id})).city.resources.iron,done.city.resources.iron);
});
