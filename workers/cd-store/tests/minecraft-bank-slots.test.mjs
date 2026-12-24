import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {bankSlotsEndpoint,bankSlotsCheckoutWebhook,bankSlotsIntentWebhook,purchasedBankSlots,bankCheckoutEnabled,BANK_PRICE,BANK_SLOTS} from "../minecraft-bank-slots.mjs";
const schema=["0007_minecraft_account_links.sql","0009_minecraft_bank_slots.sql"].map(f=>readFileSync(new URL("../migrations/"+f,import.meta.url),"utf8")).join("\n");
const ID="1b661044-c145-4687-8266-3550b847e42c",ID2="db0804b9-119c-4aac-8f26-a2faf6d57f01",origin="https://princesstg-creations.com";
function fixture(){
 const db=new DatabaseSync(":memory:");db.exec(schema);
 const ORDERS={prepare(sql){return{bind(...args){const q=db.prepare(sql);return {async first(){return q.get(...args)||null;},async all(){return {results:q.all(...args)};},async run(){return {meta:{changes:Number(q.run(...args).changes)}};}};}};}};
 const e={ORDERS,STORE_MODE:"live",FIREBASE_PROJECT:"test",REWARD_FIREBASE_PROJECT:"test",LIVE_READY:"yes",MINECRAFT_LINK_ENABLED:"yes",MINECRAFT_LINK_JAVA:"yes",MINECRAFT_PROFILE_ENABLED:"yes",MINECRAFT_MEMBERSHIP_ENABLED:"yes",MINECRAFT_BANK_ENTITLEMENTS_ENABLED:"yes",MINECRAFT_BANK_CHECKOUT_ENABLED:"yes",MINECRAFT_BANK_TAX_READY:"yes",MINECRAFT_BANK_TAX_CODE:"txcd_12345678",STRIPE_SECRET_KEY:"sk_live_fixture",STRIPE_WEBHOOK_SECRET:"whsec_fixture"};
 // Fixture records only; no real Stripe calls or secrets.
 db.prepare("INSERT INTO minecraft_links(uid,edition,minecraft_id,minecraft_name,linked_at,account_checked_at) VALUES(?,?,?,?,?,?)").run("alice","java","d8d5a69e-5b88-4d89-8d35-77c837551d38","Actual",1,1);
 const sess=new Map(),pis=new Map(),charges=new Map(),creates=[],keys=new Map();
 async function stripe(path,params,key){
  if(path==="checkout/sessions"){
   creates.push({params,key});
   if(keys.has(key))return structuredClone(sess.get(keys.get(key)));
   const id="cs_live_fixture"+creates.length,order=params.client_reference_id,qty=Number(params["line_items[0][quantity]"]);
   const session={id,mode:"payment",livemode:true,client_reference_id:order,metadata:{minecraft_bank_order:order},status:"open",payment_status:"unpaid",url:"https://checkout.stripe.com/c/pay/"+id,amount_subtotal:qty*500};
   keys.set(key,id);sess.set(id,session);return structuredClone(session);
  }
  const [kind,id]=path.split("/").length===3?[path.split("/").slice(0,2).join("/"),path.split("/")[2]]:path.split("/");
  const value=kind==="checkout/sessions"?sess.get(id):kind==="payment_intents"?pis.get(id):charges.get(id);
  if(!value)throw Error("unknown Stripe fixture "+path);return structuredClone(value);
 }
 const opts={identity:async(_project,token)=>({uid:token}),account:async (_env,uid)=>({fields:{status:{stringValue:uid==="blocked"?"inactive":"active"}}}),now:1000};
 const start=(id=ID,units=2,user="alice",extra={})=>bankSlotsEndpoint(e,{action:"start",idToken:user,id,units,...extra},stripe,origin,opts);
 const status=user=>bankSlotsEndpoint(e,{action:"status",idToken:user},stripe,origin,opts);
 const row=id=>db.prepare("SELECT * FROM minecraft_bank_slot_orders WHERE id=?").get(id);
 function paid(id=ID){
  const r=row(id),session=sess.get(r.session_id),pi="pi_fixture"+r.session_id.slice(-1),ch="ch_fixture"+r.session_id.slice(-1),subtotal=r.units*500;
  Object.assign(session,{status:"complete",payment_status:"paid",currency:"usd",automatic_tax:{status:"complete"},total_details:{amount_tax:25},amount_total:subtotal+25,payment_intent:pi});
  const intent={id:pi,status:"succeeded",livemode:true,currency:"usd",amount_received:subtotal+25,metadata:{minecraft_bank_order:id},latest_charge:ch};
  const charge={id:ch,payment_intent:pi,livemode:true,paid:true,currency:"usd",amount:subtotal+25,amount_refunded:0,refunded:false,disputed:false};
  pis.set(pi,intent);charges.set(ch,charge);return {session,intent,charge};
 }
 return {e,db,creates,sess,pis,charges,stripe,start,status,row,paid};
}
test("fixed checkout authenticated linked account, no client price or quantity abuse; disabled flag",async()=>{
 const f=fixture();assert.equal(BANK_PRICE,500);assert.equal(BANK_SLOTS,50);assert.equal(bankCheckoutEnabled(f.e),true);
 assert.equal((await f.status("alice")).linked,true);assert.equal((await f.status("bob")).linked,false);
 await assert.rejects(f.start(ID,1,"bob"),e=>e.status===409);
 await assert.rejects(f.start(ID,0),e=>e.status===400);
 await assert.rejects(f.start(ID,21),e=>e.status===400);
 await assert.rejects(f.start(ID,2,"alice",{priceCents:1}),e=>e.status===400);
 await assert.rejects(f.status("blocked"),e=>e.status===403);
 f.e.MINECRAFT_BANK_TAX_READY="no";await assert.rejects(f.start(),e=>e.status===503&&f.creates.length===0);
 f.e.MINECRAFT_BANK_TAX_READY="yes";
 const result=await f.start();assert.match(result.checkoutUrl,/^https:\/\/checkout.stripe.com\//);
 assert.equal(f.creates[0].params["line_items[0][price_data][unit_amount]"],"500");
 assert.equal(f.creates[0].params["line_items[0][quantity]"],"2");assert.equal(f.creates[0].params["payment_intent_data[metadata][minecraft_bank_order]"],ID);
 assert.equal((await f.start()).checkoutUrl,result.checkoutUrl);assert.equal(f.creates.length,1);
 await assert.rejects(f.start(ID,3),e=>e.status===409);
 assert.equal(await purchasedBankSlots(f.e,"alice"),0);
});
test("pending or malformed checkout never grants; exactly once paid even after retries",async()=>{
 const f=fixture();await f.start();const sessionId=f.row(ID).session_id;
 assert.deepEqual(await bankSlotsCheckoutWebhook(f.e,f.stripe,sessionId),{status:"pending"});
 const q=f.paid();q.session.amount_subtotal=1;
 await assert.rejects(bankSlotsCheckoutWebhook(f.e,f.stripe,sessionId),e=>e.status===409);
 assert.equal(await purchasedBankSlots(f.e,"alice"),0);
 q.session.amount_subtotal=1000;assert.equal((await bankSlotsCheckoutWebhook(f.e,f.stripe,sessionId)).status,"paid");
 assert.equal(await purchasedBankSlots(f.e,"alice"),100);
 await bankSlotsCheckoutWebhook(f.e,f.stripe,sessionId);await bankSlotsIntentWebhook(f.e,f.stripe,q.intent);
 assert.equal(await purchasedBankSlots(f.e,"alice"),100);
 assert.equal(await purchasedBankSlots(f.e,"bob"),0);
 await f.start(ID2,1);const second=f.paid(ID2);await bankSlotsCheckoutWebhook(f.e,f.stripe,second.session.id);
 assert.equal(await purchasedBankSlots(f.e,"alice"),150);
});
test("refund/dispute revokes only that order, never regrants on a late replay",async()=>{
 const f=fixture();await f.start(ID,2);const first=f.paid();await bankSlotsCheckoutWebhook(f.e,f.stripe,first.session.id);
 await f.start(ID2,1);const second=f.paid(ID2);await bankSlotsCheckoutWebhook(f.e,f.stripe,second.session.id);
 assert.equal(await purchasedBankSlots(f.e,"alice"),150);
 first.charge.amount_refunded=1;
 await bankSlotsIntentWebhook(f.e,f.stripe,first.intent);
 assert.equal(f.row(ID).status,"revoked");assert.equal(await purchasedBankSlots(f.e,"alice"),50);
 first.charge.amount_refunded=0;await bankSlotsCheckoutWebhook(f.e,f.stripe,first.session.id);assert.equal(await purchasedBankSlots(f.e,"alice"),50);
 await bankSlotsIntentWebhook(f.e,f.stripe,second.intent,{forceRevoked:true});assert.equal(await purchasedBankSlots(f.e,"alice"),0);
});
test("unpaid failed checkout stays unentitled; later verified payment can settle without duplicate",async()=>{
 const f=fixture();await f.start();const sessionId=f.row(ID).session_id;
 await bankSlotsCheckoutWebhook(f.e,f.stripe,sessionId,{failed:true});assert.equal(f.row(ID).status,"failed");assert.equal(await purchasedBankSlots(f.e,"alice"),0);
 const q=f.paid();await bankSlotsCheckoutWebhook(f.e,f.stripe,q.session.id);assert.equal(await purchasedBankSlots(f.e,"alice"),100);
 f.e.STORE_MODE="test";assert.equal(await purchasedBankSlots(f.e,"alice"),0);
});
