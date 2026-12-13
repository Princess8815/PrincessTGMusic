import test from "node:test";
import assert from "node:assert/strict";
import {DAY_MS,validatePack,validateCatalog,memberStatus,extendMembership,receiptMatches} from "../../../script/digital-packs-core.mjs";
import {digitalAdminAction,digitalStart,fulfillDigital} from "../digital-packs.mjs";
const id="00000000-0000-4000-8000-000000000001",id2="00000000-0000-4000-8000-000000000002",NOW=Date.UTC(2026,10,26);
const membership={id:"membership-30",kind:"membership",name:"Thirty days",description:"Prepaid membership",priceCents:500,active:true,taxCode:"txcd_10000000",days:30};
const coins={id:"coins-100",kind:"coins",name:"100 Star Coins",description:"100 virtual coins",priceCents:200,active:true,taxCode:"txcd_10000000",coins:100};
const uid="member",root="docs",user="users/"+uid,member="memberships/"+uid,wallet=user+"/wallets/starCoins";
function fixture(){
 let seq=0;const docs=new Map(),writes=[];
 for(const [name,role] of [["owner","owner"],["admin","admin"],[uid,"user"]])docs.set("users/"+name,{updateTime:"0",fields:{role:{stringValue:role},status:{stringValue:"active"}}});
 const read=async key=>docs.get(key)||null;
 const commit=async batch=>{
  for(const w of batch){const key=(w.verify||w.update?.name).slice(root.length+1),old=docs.get(key),pre=w.currentDocument;if(pre?.exists===false&&old||pre?.updateTime!==undefined&&old?.updateTime!==pre.updateTime)return false;}
  writes.push(batch);seq++;
  for(const w of batch)if(w.update){const key=w.update.name.slice(root.length+1),old=docs.get(key);docs.set(key,{fields:w.updateMask?{...old?.fields,...w.update.fields}:w.update.fields,updateTime:String(seq)});}
  return true;
 };
 const admin=(name,input)=>digitalAdminAction({root,read,commit,uid:name,input});
 return {docs,writes,read,commit,admin};
}
function payment(orderId,pack,sessionId="cs_live_test123"){
 const session={id:sessionId,mode:"payment",livemode:true,status:"complete",payment_status:"paid",currency:"usd",client_reference_id:orderId,metadata:{digital_order_id:orderId},amount_subtotal:pack.priceCents,amount_total:pack.priceCents+20,automatic_tax:{status:"complete"},payment_intent:"pi_abc"};
 const intent={id:"pi_abc",livemode:true,status:"succeeded",currency:"usd",amount_received:session.amount_total,metadata:{digital_order_id:orderId}};
 return {session,intent};
}
async function begin(f,pack,orderId=id,who=uid){
 await f.admin("owner",{action:"save",pack});
 const calls=[];
 const stripe=async(path,params,key)=>{calls.push({path,params,key});return {id:"cs_live_"+orderId.replace(/-/g,""),status:"open",livemode:true,client_reference_id:orderId,url:"https://checkout.stripe.com/c/pay/example"};};
 const result=await digitalStart({root,read:f.read,commit:f.commit,uid:who,input:{id:orderId,packId:pack.id,priceCents:1,days:9999,coins:999999},stripe,origin:"https://princesstgcreations.pages.dev",clock:()=>NOW});
 return {result,calls,payment:payment(orderId,pack,result.sessionId)};
}
const fulfill=(f,orderId,p,now=NOW,refunded=false)=>fulfillDigital({root,read:f.read,commit:f.commit,id:orderId,...p,clock:()=>now,refunded});
test("Free expires exactly at boundary, paid days stack, expired memberships restart",()=>{
 assert.equal(memberStatus(null,NOW).status,"free");assert.equal(memberStatus(NOW,NOW).status,"free");
 assert.equal(memberStatus(NOW+1,NOW).status,"paid");
 assert.equal(extendMembership(NOW-1,30,NOW),NOW+30*DAY_MS);
 assert.equal(extendMembership(NOW+30*DAY_MS,7,NOW),NOW+37*DAY_MS);
 assert.equal(extendMembership(new Date(NOW+DAY_MS).toISOString(),1,NOW),NOW+2*DAY_MS);
});
test("Owner alone edits packs; validation rejects unsafe inputs",async()=>{
 const f=fixture();await assert.rejects(()=>f.admin("admin",{action:"save",pack:coins}),/Owner/);await assert.rejects(()=>f.admin(uid,{action:"list"}),/Owner/);
 await f.admin("owner",{action:"save",pack:coins});assert.equal((await f.admin("owner",{action:"list"})).packs[0].coins,100);
 assert.throws(()=>validatePack({...coins,priceCents:1}));assert.throws(()=>validatePack({...coins,coins:-1}));assert.throws(()=>validateCatalog([coins,coins]));assert.throws(()=>validatePack({...coins,taxCode:"invalid"}));
});
test("Checkout snapshots authoritative price and idempotent session reference",async()=>{
 const f=fixture(),p=await begin(f,membership);
 assert.equal(p.calls[0].params["line_items[0][price_data][unit_amount]"],"500");assert.equal(p.calls[0].key,"digital-"+id);
 assert.equal(p.calls[0].params["allowed_payment_method_types[0]"],"card");
 assert.ok(!Object.keys(p.calls[0].params).some(k=>k.startsWith("payment_method_types")));
 assert.equal(p.calls[0].params["automatic_tax[enabled]"],"true");assert.equal(p.calls[0].params.mode,"payment");
 await f.admin("owner",{action:"save",pack:{...membership,priceCents:900,days:60}});
 const order=JSON.parse(f.docs.get("digitalOrders/"+id).fields.payload.stringValue);assert.equal(order.pack.days,30);assert.equal(order.pack.priceCents,500);
 await assert.rejects(()=>digitalStart({root,read:f.read,commit:f.commit,uid:"admin",input:{id,packId:membership.id},stripe:async()=>{throw Error("should not call");},origin:"https://princesstgcreations.pages.dev",clock:()=>NOW}),/another purchase/);
});
test("Receipt validation rejects unpaid, incorrect amount, test and unmatched payments",()=>{
 const p=payment(id,membership),o={id,pack:membership,sessionId:p.session.id};
 assert.equal(receiptMatches(o,p.session,p.intent),true);
 assert.equal(receiptMatches(o,{...p.session,livemode:false},p.intent),false);
 assert.equal(receiptMatches(o,{...p.session,payment_status:"unpaid"},p.intent),false);
 assert.equal(receiptMatches(o,{...p.session,amount_subtotal:1},p.intent),false);
 assert.equal(receiptMatches(o,p.session,{...p.intent,amount_received:1}),false);
});
test("Membership fulfillment is atomic, replay safe and stacks concurrent purchases",async()=>{
 const f=fixture(),p=await begin(f,membership,id),q=await begin(f,{...membership,days:7},id2);
 await Promise.all([fulfill(f,id,p.payment),fulfill(f,id2,q.payment)]);
 assert.equal(Date.parse(f.docs.get(member).fields.expiresAt.timestampValue),NOW+37*DAY_MS);
 await fulfill(f,id,p.payment);assert.equal(Date.parse(f.docs.get(member).fields.expiresAt.timestampValue),NOW+37*DAY_MS);
});
test("Coin packs credit existing wallet once; refunded payments do not grant credits",async()=>{
 const f=fixture();f.docs.set(wallet,{updateTime:"0",fields:{currency:{stringValue:"starCoins"},balance:{integerValue:"45"}}});
 const p=await begin(f,coins,id);await fulfill(f,id,p.payment);await fulfill(f,id,p.payment);assert.equal(f.docs.get(wallet).fields.balance.integerValue,"145");
 const q=await begin(f,coins,id2);assert.equal((await fulfill(f,id2,q.payment,NOW,true)).status,"refund_review");assert.equal(f.docs.get(wallet).fields.balance.integerValue,"145");
 await fulfill(f,id2,q.payment);assert.equal(f.docs.get(wallet).fields.balance.integerValue,"145");
});
test("Archived account requires support review instead of delivering a pack",async()=>{
 const f=fixture(),p=await begin(f,membership);
 f.docs.set(user,{updateTime:"99",fields:{status:{stringValue:"archived"},role:{stringValue:"user"}}});
 assert.equal((await fulfill(f,id,p.payment)).status,"refund_review");assert.equal(f.docs.has(member),false);
});

test("sandbox purchases cannot change production membership or wallet",async()=>{
 const f=fixture();await f.admin("owner",{action:"save",pack:membership});
 const args={root,read:f.read,commit:f.commit,uid,input:{id,packId:membership.id},mode:"test",origin:"http://localhost:5501",clock:()=>NOW,stripe:async()=>({id:"cs_test_abc123",status:"open",livemode:false,client_reference_id:id,url:"https://checkout.stripe.com/c/pay/test"})};
 const result=await digitalStart(args);
 const p=payment(id,membership,result.sessionId);p.session.livemode=false;p.intent.livemode=false;
 const done=await fulfillDigital({root,read:f.read,commit:f.commit,id,...p,mode:"test",clock:()=>NOW});assert.equal(done.status,"fulfilled");
 assert.equal(f.docs.has(member),false);assert.equal(f.docs.has(wallet),false);assert.equal(Date.parse(f.docs.get("digitalTestMemberships/"+uid).fields.expiresAt.timestampValue),NOW+30*DAY_MS);
 await digitalAdminAction({root,read:f.read,commit:f.commit,uid:"owner",input:{action:"save",pack:{...membership,priceCents:200,days:365}},mode:"test"});
 assert.equal((await f.admin("owner",{action:"list"})).packs[0].days,30);
 assert.equal((await digitalAdminAction({root,read:f.read,commit:f.commit,uid:"owner",input:{action:"list"},mode:"test"})).packs[0].days,365);
 await assert.rejects(()=>fulfillDigital({root,read:f.read,commit:f.commit,id,...p,mode:"live",clock:()=>NOW}),/unavailable/);
});
test("sandbox coin fulfillment remains isolated from real coins",async()=>{
 const f=fixture();await f.admin("owner",{action:"save",pack:coins});
 const r=await digitalStart({root,read:f.read,commit:f.commit,uid,input:{id,packId:coins.id},mode:"test",origin:"http://localhost:5501",clock:()=>NOW,stripe:async()=>({id:"cs_test_xyz123",status:"open",livemode:false,client_reference_id:id,url:"https://checkout.stripe.com/c/pay/test"})});
 const p=payment(id,coins,r.sessionId);p.session.livemode=false;p.intent.livemode=false;
 f.docs.set(wallet,{updateTime:"0",fields:{balance:{integerValue:"50"}}});
 await fulfillDigital({root,read:f.read,commit:f.commit,id,...p,mode:"test",clock:()=>NOW});
 await fulfillDigital({root,read:f.read,commit:f.commit,id,...p,mode:"test",clock:()=>NOW});
 assert.equal(f.docs.get(wallet).fields.balance.integerValue,"50");assert.equal(f.docs.get("digitalTestWallets/"+uid).fields.balance.integerValue,"100");
});

test("all existing live packs persist and appear in sandbox even after isolated edits",async()=>{
 const f=fixture();
 const annual={...membership,id:"annual-365",days:365,name:"365 days"};
 await f.admin("owner",{action:"save",pack:membership});
 await digitalAdminAction({root,read:f.read,commit:f.commit,uid:"owner",input:{action:"save",pack:{...membership,days:60}},mode:"test"});
 await f.admin("owner",{action:"save",pack:annual});
 await f.admin("owner",{action:"save",pack:coins});
 const list=await digitalAdminAction({root,read:f.read,commit:f.commit,uid:"owner",input:{action:"list"},mode:"test"});
 assert.equal(list.packs.length,3);assert.equal(list.packs.find(p=>p.id===annual.id).days,365);
 assert.equal(list.packs.find(p=>p.id===membership.id).days,60);
 const real=await f.admin("owner",{action:"list"});assert.equal(real.packs.length,3);assert.equal(real.packs.find(p=>p.id===membership.id).days,30);
 const started=await digitalStart({root,read:f.read,commit:f.commit,uid,input:{id,packId:annual.id},mode:"test",origin:"http://localhost:5501",clock:()=>NOW,stripe:async()=>({id:"cs_test_annual",status:"open",livemode:false,client_reference_id:id,url:"https://checkout.stripe.com/c/pay/test"})});
 assert.equal(started.status,"pending");
});

test("tier checkout preserves prepaid legacy time, queues changes and revokes only the refunded term",async()=>{
 const {membershipPack}=await import("../../../script/membership-tiers.mjs");
 const {scheduledMembership,scheduledCreditPeriod}=await import("../../../script/membership-schedule.mjs");
 const f=fixture(),legacyEnd=NOW+7*DAY_MS;
 f.docs.set(member,{updateTime:"0",fields:{expiresAt:{timestampValue:new Date(legacyEnd).toISOString()}}});
 const annual={...membershipPack("aqualily",true),taxCode:"txcd_10000000"};
 const upgrade=await begin(f,annual,id);
 const next=await begin(f,{...membershipPack("marina"),taxCode:"txcd_10000000"},id2);
 await fulfill(f,id,upgrade.payment);await fulfill(f,id2,next.payment);await fulfill(f,id,upgrade.payment);
 const state=()=>{const m=f.docs.get(member).fields;return {creditGrants:m.creditGrants.stringValue,expiresAt:m.expiresAt.timestampValue,legacyUntil:m.legacyUntil.timestampValue};};
 assert.equal(scheduledMembership(state(),NOW).tier,"flowey");
 assert.equal(scheduledMembership(state(),legacyEnd).tier,"aqualily");
 assert.equal(scheduledCreditPeriod(state(),legacyEnd+364*DAY_MS).budget,10000);
 assert.equal(scheduledMembership(state(),legacyEnd+365*DAY_MS).tier,"marina");
 const refundedAt=legacyEnd+DAY_MS;
 await fulfill(f,id,upgrade.payment,refundedAt,true);
 assert.equal(scheduledMembership(state(),refundedAt).tier,"marina");
 assert.equal(Date.parse(state().expiresAt),refundedAt+30*DAY_MS);
 await fulfill(f,id,upgrade.payment,refundedAt+DAY_MS,true);
 await fulfill(f,id,upgrade.payment,refundedAt+DAY_MS);
 assert.equal(JSON.parse(state().creditGrants).length,1);
 assert.equal(scheduledCreditPeriod(state(),refundedAt).key,id2+":0");
});

test("configured tier catalog supplies real monthly/annual prices without enabling legacy SKUs for new orders",async()=>{
 const f=fixture();await f.admin("owner",{action:"save",pack:membership});
 const args={root,read:f.read,commit:f.commit,uid,mode:"test",taxCode:"txcd_10000000",origin:"http://localhost:5501",clock:()=>NOW};
 await assert.rejects(()=>digitalStart({...args,input:{id,packId:membership.id}}),/no longer available/);
 let price;
 const started=await digitalStart({...args,input:{id,packId:"marina-annual",priceCents:1},stripe:async(path,body)=>{
  price=body["line_items[0][price_data][unit_amount]"];
  return {id:"cs_test_gold",status:"open",livemode:false,client_reference_id:id,url:"https://checkout.stripe.com/c/pay/test"};
 }});
 assert.equal(started.status,"pending");assert.equal(price,String(9900*10));
 assert.equal(f.docs.has("digitalOrders/"+id),false);
});

test("old annual catalog documents sell at the discount, rejecting a stale preview before Stripe",async()=>{
 const {membershipPack}=await import("../../../script/membership-tiers.mjs");
 const f=fixture(),p={...membershipPack("flowey",true),priceCents:12000,taxCode:"txcd_10000000"};
 assert.throws(()=>validatePack(p),/price/);
 assert.equal(validateCatalog([p])[0].priceCents,12000);
 f.docs.set("digitalPackConfig/catalog",{updateTime:"1",fields:{payload:{stringValue:JSON.stringify([p])}}});
 const args={root,read:f.read,commit:f.commit,uid,origin:"https://princesstgcreations.pages.dev",clock:()=>NOW};
 await assert.rejects(()=>digitalStart({...args,input:{id,packId:p.id,expectedPriceCents:12000}}),/Refresh/);
 assert.equal(f.docs.has("digitalOrders/"+id),false);
 const {url}=await digitalStart({...args,input:{id,packId:p.id,expectedPriceCents:10000},stripe:async (path,body)=>{
  assert.equal(body["line_items[0][price_data][unit_amount]"],"10000");
  assert.match(body.success_url,/upgrade-membership\.html\?digitalReturn=/);
  return {id:"cs_live_discount",status:"open",livemode:true,client_reference_id:id,url:"https://checkout.stripe.com/c/pay/example"};
 }});
 assert.match(url,/stripe/);
});
test("a pending full-price annual checkout remains fulfillable without repricing its receipt",async()=>{
 const {membershipPack}=await import("../../../script/membership-tiers.mjs");
 const pack={...membershipPack("aqualily",true),taxCode:"txcd_10000000",priceCents:36000};
 const f=fixture(),p=payment(id,pack),path="digitalOrders/"+id;
 f.docs.set(path,{updateTime:"0",fields:{payload:{stringValue:JSON.stringify({id,uid,pack,created:NOW,status:"pending",sessionId:p.session.id,mode:"live"})}}});
 assert.equal((await fulfill(f,id,p)).status,"fulfilled");
 const memberFields=f.docs.get(member).fields;
 assert.equal(Date.parse(memberFields.expiresAt.timestampValue),NOW+365*DAY_MS);
 assert.equal(JSON.parse(memberFields.creditGrants.stringValue)[0].periods,12);
});

test("integrated membership uses Stripe Elements, automatic tax and no shipping address",async()=>{
 const {membershipPack}=await import("../../../script/membership-tiers.mjs");
 const f=fixture(),pack={...membershipPack("flowey"),taxCode:"txcd_10000000"};
 await f.admin("owner",{action:"save",pack,mode:"test"});
 const phase={root,read:f.read,commit:f.commit,uid,mode:"test",origin:"https://branch.princesstgcreations.pages.dev",clock:()=>NOW,
  input:{id,packId:pack.id,expectedPriceCents:1000,checkoutSurface:"elements",billing_address_collection:"required",ui_mode:"hosted"},
  email:"player@example.com",publishableKey:"pk_test_fixture"};
 const session={id:"cs_test_elements123",ui_mode:"elements",mode:"payment",status:"open",livemode:false,client_reference_id:id,
  metadata:{digital_order_id:id},client_secret:"cs_test_elements123_secret_fixture"};
 let created=0;
 const stripe=async(path,params,key)=>{
  if(params){
   created++;
   assert.equal(path,"checkout/sessions");assert.equal(key,"digital-"+id);
   assert.equal(params.ui_mode,"elements");assert.equal(params.billing_address_collection,"auto");
   assert.equal(params["automatic_tax[enabled]"],"true");assert.equal(params.customer_email,"player@example.com");
   assert.equal(params["line_items[0][price_data][unit_amount]"],"1000");
   assert.match(params.return_url,/upgrade-membership\.html\?digitalReturn=.*session_id=\{CHECKOUT_SESSION_ID\}/);
   assert.ok(!params.success_url&&!params.cancel_url&&!Object.keys(params).some(k=>k.startsWith("shipping")));
  }else assert.equal(path,"checkout/sessions/"+session.id);
  return session;
 };
 const open=await digitalStart({...phase,stripe});
 assert.equal(open.surface,"elements");assert.equal(open.clientSecret,session.client_secret);assert.equal(open.url,undefined);
 const doc=JSON.parse(f.docs.get("digitalTestOrders/"+id).fields.payload.stringValue);
 assert.equal(doc.checkoutSurface,"elements");
 assert.equal(Object.hasOwn(doc,"clientSecret"),false);assert.equal(Object.hasOwn(doc,"email"),false);
 const resume=await digitalStart({...phase,stripe,input:{id,packId:pack.id}});
 assert.equal(resume.clientSecret,open.clientSecret);assert.equal(created,1);
 await assert.rejects(()=>digitalStart({...phase,publishableKey:"pk_live_wrong",stripe}),/unavailable/);
 await assert.rejects(()=>digitalStart({...phase,stripe:async()=>({...session,livemode:true})}),/verified/);
});

test("unsupported integrated checkout never falls back to hosted payment",async()=>{
 const f=fixture();await f.admin("owner",{action:"save",pack:membership});
 await assert.rejects(()=>digitalStart({root,read:f.read,commit:f.commit,uid,input:{id,packId:membership.id,checkoutSurface:"elements"},clock:()=>NOW,origin:"https://princesstg-creations.com",publishableKey:null,stripe:async()=>{throw Error("unexpected");}}),/unavailable/);
 assert.equal(f.docs.has("digitalOrders/"+id),false);
});

async function topupFixture(t,mode="test"){
 const {DatabaseSync}=await import("node:sqlite"),sqlite=new DatabaseSync(":memory:");
 sqlite.exec("CREATE TABLE creative_environment(id INTEGER PRIMARY KEY, mode TEXT NOT NULL)");
 sqlite.prepare("INSERT INTO creative_environment VALUES(1,?)").run(mode);
 t.after(()=>sqlite.close());
 const db={prepare(sql){return {run:async()=>sqlite.prepare(sql).run(),bind(...args){return{
  run:async()=>({meta:{changes:sqlite.prepare(sql).run(...args).changes}}),
  first:async()=>sqlite.prepare(sql).get(...args),all:async()=>({results:sqlite.prepare(sql).all(...args)})
 };}};}};
 return {db,sqlite};
}
test("$2 Stripe top-up price and grant size use the verified sandbox tier, never user input",async t=>{
 const {TOPUP_ID,topupEnabled}=await import("../creative-topups.mjs"),{db}=await topupFixture(t),f=fixture(),calls=[];
 const tx={...f,root,uid,origin:"https://preview.princesstgcreations.pages.dev",clock:()=>NOW,mode:"test",creativeDb:db,creditTaxCode:"txcd_10000000",renewalsEnabled:true,
  email:"test@example.com",publishableKey:"pk_test_demo",stripe:async(path,body,key)=>{
   calls.push({path,body,key});
   assert.equal(body.mode,"payment");assert.equal(body.ui_mode,"elements");assert.equal(body.billing_address_collection,"auto");
   assert.equal(body["line_items[0][price_data][unit_amount]"],"200");
   assert.equal(body["allowed_payment_method_types[0]"],"card");assert.ok(!Object.keys(body).some(k=>/^(subscription_data|payment_method_types)/.test(k)));
   assert.match(body.return_url,/\/pages\/creative-credits\.html\?digitalReturn=/);
   const oid=body.client_reference_id,sid="cs_test_pack"+calls.length;
   return {id:sid,mode:"payment",ui_mode:"elements",livemode:false,status:"open",client_reference_id:oid,client_secret:sid+"_secret_demo",metadata:{digital_order_id:oid}};
 }};
 const start=(who,credits,orderId=id,overrides={})=>digitalStart({...tx,uid:who,...overrides,input:{id:orderId,packId:TOPUP_ID,expectedPriceCents:200,expectedCredits:credits,checkoutSurface:"elements",staff:true,tier:"marina"}});
 const state=tier=>({updateTime:tier,fields:{tier:{stringValue:tier},expiresAt:{timestampValue:new Date(NOW+30*DAY_MS).toISOString()}}});
 const testMember="digitalTestMemberships/"+uid;
 f.docs.set("memberships/"+uid,state("marina")); // A live plan doesn't change sandbox eligibility.
 await assert.rejects(()=>start(uid,2000),{status:403});
 f.docs.set(testMember,state("flowey"));
 await assert.rejects(()=>start(uid,1000),{status:403});
 f.docs.set(testMember,state("aqualily"));
 await assert.rejects(()=>start(uid,2000),{status:409});
 assert.equal(await topupEnabled({CREATIVE_TOPUP_CHECKOUT:"yes",STORE_MODE:"live",CREATIVE_TOPUP_TAX_CODE:"txcd_10000000",CREATIVE_DB:db}),false);
 assert.equal(calls.length,0);
 const wrongLedger=await topupFixture(t,"live");
 await assert.rejects(()=>start(uid,1000,id,{creativeDb:wrongLedger.db}),{status:503});
 const one=await start(uid,1000),two=await start("admin",2000,id2);
 assert.equal(one.autoRenew,false);assert.equal(two.autoRenew,false);
 assert.equal(calls[0].key,"digital-"+id);assert.equal(calls.length,2);
 for(const [oid,qty] of [[id,1000],[id2,2000]]){
  const draft=JSON.parse(f.docs.get("digitalTestOrders/"+oid).fields.payload.stringValue);
  assert.equal(draft.pack.credits,qty);assert.equal(draft.pack.kind,"creative");
 }
 assert.equal(f.docs.get(testMember).fields.tier.stringValue,"aqualily");
 assert.equal(f.docs.has("digitalTestWallets/"+uid),false);
 assert.throws(()=>validatePack({id:TOPUP_ID,kind:"creative",priceCents:200,credits:2000}));
});

test("paid top-up fulfillment is exactly once, survives a month, and refund replay cannot restore it",async t=>{
 const {creativePack}=await import("../creative-topups.mjs"),{balance}=await import("../../ai/creative-access.mjs"),{db}=await topupFixture(t),f=fixture();
 const pack=creativePack(2,"txcd_10000000"),sid="cs_test_topup1";
 const doc=(id,sid)=>({updateTime:id,fields:{payload:{stringValue:JSON.stringify({id,uid,pack,mode:"test",status:"pending",checkoutSurface:"elements",sessionId:sid})}}});
 const checkout=(oid,sid)=>{const p=payment(oid,pack,sid);p.session.livemode=p.intent.livemode=false;return p;};
 const process=(oid,p,refunded=false)=>fulfillDigital({...f,...p,root,id:oid,mode:"test",creativeDb:db,clock:()=>NOW,refunded});
 f.docs.set("digitalTestOrders/"+id,doc(id,sid));
 const p=checkout(id,sid);
 await assert.rejects(()=>process(id,{...p,session:{...p.session,payment_status:"unpaid"}}),{status:409});
 await assert.rejects(()=>process(id,{...p,intent:{...p.intent,amount_received:1}}),{status:409});
 await assert.rejects(()=>process(id,{...p,session:{...p.session,livemode:true}}),{status:409});
 await Promise.all([process(id,p),process(id,p)]);
 const account={uid,staff:true,tier:"marina"};
 assert.equal((await balance(db,account,NOW+32*DAY_MS)).purchasedRemaining,1000);
 assert.equal((await balance(db,{...account,uid:"other"},NOW)).purchasedRemaining,0);
 assert.equal((await process(id,p,true)).status,"refund_review");
 assert.equal((await process(id,p)).status,"refund_review");
 assert.equal((await balance(db,account,NOW)).purchasedRemaining,0);
 f.docs.set("digitalTestOrders/"+id2,doc(id2,"cs_test_topup2"));
 const second=checkout(id2,"cs_test_topup2");
 assert.equal((await process(id2,second,true)).status,"refund_review");
 assert.equal((await process(id2,second)).status,"refund_review");
 assert.equal((await balance(db,account,NOW)).purchasedRemaining,0);
 assert.equal(f.docs.has("digitalTestMemberships/"+uid),false);
 assert.equal(f.docs.has("digitalTestWallets/"+uid),false);
});
