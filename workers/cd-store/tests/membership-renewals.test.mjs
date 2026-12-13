import test from "node:test";
import assert from "node:assert/strict";
import {membershipPack} from "../../../script/membership-tiers.mjs";
import {calendarMonth,scheduledCreditPeriod,scheduledMembership} from "../../../script/membership-schedule.mjs";
import {digitalStart,digitalAdminAction} from "../digital-packs.mjs";
import {autoRenewAvailable,reconcileMembershipInvoice,recoverRecurringCheckout,recurringRefund,recurringAccount,abandonRecurringCheckout} from "../membership-renewals.mjs";

const root="docs",uid="tester",orderId="00000000-0000-4000-8000-000000000001",otherId="00000000-0000-4000-8000-000000000002";
const day=(y,m,d)=>Date.UTC(y,m-1,d,12),JAN=day(2027,1,31),FEB=day(2027,2,28),MAR=day(2027,3,31);
const mode="test",orderPath="digitalTestOrders/"+orderId,accountPath="digitalTestRenewals/"+uid,memberPath="digitalTestMemberships/"+uid;
const pack=(tier="flowey",year=false)=>({...membershipPack(tier,year),taxCode:"txcd_10000000"});
const get=doc=>JSON.parse(doc.fields.payload.stringValue),timestamp=n=>({timestampValue:new Date(n).toISOString()});
const envelope=(record,rev="0")=>({updateTime:rev,fields:{payload:{stringValue:JSON.stringify(record)}}});
const mfields=f=>{
 const d=f.docs.get(memberPath)?.fields;
 return {expiresAt:d?.expiresAt.timestampValue,legacyUntil:d?.legacyUntil.timestampValue,creditGrants:d?.creditGrants.stringValue};
};
function fixture(){
 const docs=new Map(),writes=[];let seq=0;
 docs.set("users/"+uid,{updateTime:"0",fields:{role:{stringValue:"user"}}});
 docs.set("users/owner",{updateTime:"0",fields:{role:{stringValue:"owner"}}});
 const read=async path=>docs.get(path)??null;
 const commit=async batch=>{
  for(const w of batch){
   const k=(w.verify||w.update.name).slice(root.length+1),d=docs.get(k),p=w.currentDocument;
   if(p?.exists===false&&d||p?.updateTime!==undefined&&p.updateTime!==d?.updateTime)return false;
  }
  writes.push(batch);seq++;
  for(const w of batch)if(w.update)docs.set(w.update.name.slice(root.length+1),{updateTime:String(seq),fields:w.update.fields});
  return true;
 };
 return {docs,writes,read,commit,root,uid,mode,clock:()=>JAN};
}
function orderRecord(p=pack()){
 return {uid,id:orderId,pack:p,autoRenew:true,status:"pending",mode,sessionId:"cs_test_recurring",created:JAN};
}
function fixtureProvider({idSuffix="First",start=JAN,end=FEB,configured=pack(),anchor=JAN,refund=false,paid=true,canceled=false,late=false}={}){
 const order=orderRecord(configured);
 const sub={id:"sub_Member",livemode:false,customer:"cus_Buyer",status:late?"past_due":"active",latest_invoice:"in_"+idSuffix,
  metadata:{digital_order_id:orderId,ptg_membership:"calendar_v1"},cancel_at_period_end:canceled,billing_cycle_anchor:anchor/1000,
  items:{data:[{id:"si_Plan",price:{id:"price_plan",currency:"usd",unit_amount:configured.priceCents,recurring:{interval:configured.days===365?"year":"month",interval_count:1}},current_period_end:end/1000}]}};
 const base=configured.priceCents,total=base+50,invoice={id:"in_"+idSuffix,livemode:false,parent:{subscription_details:{subscription:sub.id}},customer:sub.customer,
  status:paid?"paid":"open",subtotal:base,total,amount_paid:paid?total:0,currency:"usd",collection_method:"charge_automatically",automatic_tax:{status:"complete"},
  lines:{data:[{amount:base,currency:"usd",quantity:1,pricing:{price_details:{price:"price_plan"}},
   parent:{subscription_item_details:{subscription_item:"si_Plan",proration:false}},period:{start:start/1000,end:end/1000}}]}};
 const intent={id:"pi_"+idSuffix,livemode:false,status:"succeeded",currency:"usd",amount_received:total,latest_charge:"ch_"+idSuffix};
 const charge={id:intent.latest_charge,payment_intent:intent.id,livemode:false,paid:true,currency:"usd",amount:total,amount_refunded:refund?50:0};
 const session={id:order.sessionId,mode:"subscription",livemode:false,status:"complete",payment_status:"paid",client_reference_id:order.id,
  metadata:{digital_order_id:order.id},subscription:sub.id,invoice:invoice.id};
 const mockCalls=[];
 const stripe=async(path,params,key,method)=>{
  mockCalls.push([path,params,method]);
  if(path==="invoices/"+invoice.id)return invoice;
  if(path.startsWith("invoice_payments?"))return {data:[{invoice:invoice.id,status:"paid",payment:{type:"payment_intent",payment_intent:intent.id},amount_paid:total}]};
  if(path==="payment_intents/"+intent.id)return intent;
  if(path==="charges/"+charge.id)return charge;
  if(path==="subscriptions/"+sub.id)return params?{...sub,...(method==="DELETE"?{status:"canceled"}:{cancel_at_period_end:true})}:sub;
  if(path==="checkout/sessions/"+session.id)return session;
  throw Error("Unexpected request "+path);
 };
 return {stripe,order,sub,invoice,intent,charge,session,mockCalls};
}
function seed(f,order){
 f.docs.set(orderPath,envelope(order));
 f.docs.set(accountPath,envelope({uid,orderId:order.id,created:JAN}));
}

test("test renewals use Stripe's calendar intervals; production requires an explicit independent gate",()=>{
 assert.equal(autoRenewAvailable({STORE_MODE:"test",MEMBERSHIP_TIER_CHECKOUT:"yes"}),true);
 assert.equal(autoRenewAvailable({STORE_MODE:"live",MEMBERSHIP_TIER_CHECKOUT:"yes"}),false);
 assert.equal(autoRenewAvailable({STORE_MODE:"live",MEMBERSHIP_TIER_CHECKOUT:"yes",MEMBERSHIP_AUTO_RENEW:"yes"}),true);
 assert.equal(calendarMonth(JAN,1),FEB);
 assert.equal(calendarMonth(JAN,2),MAR);
 assert.equal(calendarMonth(day(2028,2,29),12),day(2029,2,28));
 assert.equal(calendarMonth(day(2028,2,29),48),day(2032,2,29));
});

test("annual invoice grants 12 monthly allowances using the anniversary day",async()=>{
 const f=fixture(),s=fixtureProvider({start:JAN,end:day(2028,1,31),configured:pack("aqualily",true)});seed(f,s.order);
 const result=await reconcileMembershipInvoice({...f,...s,invoiceId:s.invoice.id});
 assert.equal(result.status,"fulfilled");
 const state=mfields(f);
 assert.match(scheduledCreditPeriod(state,day(2027,2,27)).key,/:0$/);
 assert.equal(scheduledCreditPeriod(state,day(2027,2,27)).refreshAt,FEB);
 assert.match(scheduledCreditPeriod(state,FEB).key,/:1$/);
 assert.equal(scheduledCreditPeriod(state,FEB).refreshAt,MAR);
 assert.equal(scheduledCreditPeriod(state,day(2028,1,30)).budget,10000);
 assert.equal(scheduledCreditPeriod(state,day(2028,1,31)).budget,0);
});

test("recurring checkout requires consent, atomically prevents two checkouts, and sets calendar Stripe prices",async()=>{
 const f=fixture(),p=pack();
 await digitalAdminAction({...f,uid:"owner",input:{action:"save",pack:p}});
 let created=0;
 const stripe=async(path,body)=>{
  assert.equal(path,"checkout/sessions");
  assert.equal(body.mode,"subscription");
  assert.equal(body["allowed_payment_method_types[0]"],"card");
  assert.ok(!Object.keys(body).some(k=>k.startsWith("payment_method_types")));
  assert.equal(body["automatic_tax[enabled]"],"true");
  assert.equal(body["line_items[0][price_data][recurring][interval]"],"month");
  assert.equal(body["subscription_data[metadata][ptg_membership]"],"calendar_v1");
  assert.ok(!body["payment_intent_data[metadata][digital_order_id]"]);
  created++;
  const oid=body.client_reference_id;
  return {id:"cs_test_recurring",mode:"subscription",livemode:false,status:"open",ui_mode:"elements",metadata:{digital_order_id:oid},client_reference_id:oid,client_secret:"cs_test_recurring_secret_test"};
 };
 const common={...f,stripe,origin:"https://branch.princesstgcreations.pages.dev",publishableKey:"pk_test_demo",email:"test@example.com",renewalsEnabled:true};
 const make=(id,consent)=>({...common,input:{id,packId:p.id,checkoutSurface:"elements",autoRenewConsent:consent}});
 await assert.rejects(()=>digitalStart(make(orderId,false)),/renewal terms/);
 const results=await Promise.allSettled([digitalStart(make(orderId,true)),digitalStart(make(otherId,true))]);
 assert.equal(results.filter(x=>x.status==="fulfilled").length,1);assert.equal(created,1);
 assert.equal(results.find(x=>x.status==="fulfilled").value.autoRenew,true);
 assert.equal(results.find(x=>x.status==="fulfilled").value.interval,"month");
});

test("recurring checkout respects preserved prepaid time and expired drafts can be replaced",async()=>{
 const f=fixture(),p=pack();
 await digitalAdminAction({...f,uid:"owner",input:{action:"save",pack:p}});
 f.docs.set(memberPath,{updateTime:"1",fields:{expiresAt:timestamp(FEB)}});
 const start={...f,renewalsEnabled:true,publishableKey:"pk_test_demo",email:"test@example.com",origin:"https://branch.princesstgcreations.pages.dev",
  input:{id:orderId,packId:p.id,checkoutSurface:"elements",autoRenewConsent:true},stripe:async()=>{throw Error("no Stripe call");}};
 await assert.rejects(()=>digitalStart(start),/prepaid access/);
 assert.equal(f.docs.get(memberPath).fields.expiresAt.timestampValue,new Date(FEB).toISOString());
 f.docs.delete(memberPath);
 seed(f,{...orderRecord(p),sessionId:null});
 assert.equal((await abandonRecurringCheckout({...f,stripe:start.stripe},orderId)).status,"canceled");
 assert.equal(get(f.docs.get(orderPath)).status,"canceled");
});

test("paid invoice grants are replay safe, calendar renewals add only verified time, refunds revoke exactly one term",async()=>{
 const f=fixture(),first=fixtureProvider();seed(f,first.order);
 const terms=()=>JSON.parse(mfields(f).creditGrants);
 assert.equal((await recoverRecurringCheckout({...f,...first},first.order,first.session)).status,"fulfilled");
 const count=f.writes.length;
 assert.equal((await reconcileMembershipInvoice({...f,...first,invoiceId:first.invoice.id})).status,"fulfilled");
 assert.equal(f.writes.length,count);
 assert.equal(asDate(mfields(f).expiresAt),FEB);
 const unpaid=fixtureProvider({idSuffix:"Second",start:FEB,end:MAR,paid:false});
 assert.equal((await reconcileMembershipInvoice({...f,...unpaid,invoiceId:unpaid.invoice.id,clock:()=>FEB-10})).status,"pending");
 assert.equal(terms().length,1);
 const renewal=fixtureProvider({idSuffix:"Second",start:FEB,end:MAR});
 assert.equal((await reconcileMembershipInvoice({...f,...renewal,invoiceId:renewal.invoice.id,clock:()=>FEB-10})).status,"fulfilled");
 assert.equal(asDate(mfields(f).expiresAt),MAR);
 assert.equal(terms().length,2);
 const refund=fixtureProvider({idSuffix:"First",refund:true});
 assert.equal((await recurringRefund({...f,...refund,renewalsEnabled:true,clock:()=>FEB-10},refund.intent.id)).status,"refund_review");
 assert.equal(terms().length,1);assert.equal(terms()[0].id,renewal.invoice.id);
 assert.equal(scheduledMembership(mfields(f),FEB-10).tier,"bubbles");
 assert.equal(scheduledMembership(mfields(f),FEB).tier,"flowey");
 assert.ok(!f.docs.has("memberships/"+uid));
});
const asDate=v=>Date.parse(v);

test("overlapping/prepaid and spoofed receipts cannot create paid time",async()=>{
 const f=fixture(),p=fixtureProvider();seed(f,p.order);
 const ctx={...f,...p,invoiceId:p.invoice.id,clock:()=>JAN};
 p.invoice.total-=1;
 await assert.rejects(()=>reconcileMembershipInvoice(ctx),/did not match/);
 p.invoice.total+=1;
 f.docs.set(memberPath,{updateTime:"1",fields:{expiresAt:timestamp(FEB)}});
 await assert.rejects(()=>reconcileMembershipInvoice(ctx),/overlaps/);
 assert.equal(f.docs.get(memberPath).fields.expiresAt.timestampValue,new Date(FEB).toISOString());
});

test("account owner can cancel without shortening paid access, and an unpaid renewal stops retries",async()=>{
 const f=fixture(),p=fixtureProvider();seed(f,p.order);
 await reconcileMembershipInvoice({...f,...p,invoiceId:p.invoice.id});
 const canceled=await recurringAccount({...f,...p},{cancel:true});
 assert.equal(canceled.subscription.autoRenew,false);assert.equal(canceled.paidThrough,FEB);
 assert.deepEqual(p.mockCalls.at(-1),["subscriptions/sub_Member",{cancel_at_period_end:"true"},undefined]);
 assert.equal(scheduledMembership(mfields(f),JAN).tier,"flowey");
 const late=fixtureProvider({late:true});
 const stopped=await recurringAccount({...f,...late},{cancel:true});
 assert.equal(stopped.subscription.autoRenew,false);assert.equal(stopped.paidThrough,FEB);
 assert.deepEqual(late.mockCalls.at(-1),["subscriptions/sub_Member",{prorate:"false",invoice_now:"false"},"DELETE"]);
 f.docs.set("digitalTestRenewals/stranger",f.docs.get(accountPath));
 await assert.rejects(()=>recurringAccount({...f,...late,uid:"stranger"},{cancel:true}),{status:403});
});

test("Profile can recover a paid renewal when its webhook is delayed",async()=>{
 const f=fixture(),p=fixtureProvider();seed(f,p.order);
 const state=await recurringAccount({...f,...p,clock:()=>JAN});
 assert.equal(state.subscription.autoRenew,true);
 assert.equal(state.paidThrough,FEB);
 assert.equal(asDate(mfields(f).expiresAt),FEB);
});
