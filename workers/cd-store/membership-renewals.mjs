import {DAY,asTime} from "../../script/membership-schedule.mjs";
import {validatePack} from "../../script/digital-packs-core.mjs";
import {paidCalendarTerm,revokeCalendarTerm} from "./membership-fulfillment.mjs";

const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const providerId=(s,prefix)=>typeof s==="string"&&new RegExp("^"+prefix+"_[A-Za-z0-9]+$").test(s);
const id=s=>typeof s==="string"?s:s?.id;
const terminal=status=>["canceled","incomplete_expired"].includes(status);
const audit=(mode,group,key)=>(mode==="test"?"digitalTest":"digital")+group+"/"+key;
export const renewOrderPath=(mode,key)=>audit(mode,"Orders",key);
export const renewAccountPath=(mode,uid)=>audit(mode,"Renewals",uid);
const invoicePath=(mode,key)=>audit(mode,"MembershipInvoices",key);
const paymentPath=(mode,key)=>audit(mode,"MembershipPayments",key);
const membershipPath=(mode,uid)=>(mode==="test"?"digitalTestMemberships/":"memberships/")+uid;
export const value=doc=>doc?.fields?.payload?.stringValue?JSON.parse(doc.fields.payload.stringValue):null;
const pre=d=>d?{updateTime:d.updateTime}:{exists:false};
const write=(root,path,old,record)=>({update:{name:root+"/"+path,fields:{payload:{stringValue:JSON.stringify(record)}}},currentDocument:pre(old)});
const verify=(root,path,doc)=>({verify:root+"/"+path,currentDocument:pre(doc)});
const stripeTime=seconds=>Number.isSafeInteger(seconds)&&seconds>0?seconds*1000:0;
const timeFor=doc=>asTime(doc?.fields?.expiresAt?.timestampValue);
const invoiceSub=i=>id(i?.parent?.subscription_details?.subscription??i?.subscription);
const activeCheckout=(session,order,mode)=>typeof session?.id==="string"&&session.id.startsWith("cs_"+mode+"_")
 &&session.livemode===(mode==="live")&&session.mode==="subscription"&&session.client_reference_id===order.id
 &&session.metadata?.digital_order_id===order.id&&(order.sessionId===session.id||!order.sessionId);
const sameSub=(sub,order,mode)=>providerId(sub?.id,"sub")&&sub.livemode===(mode==="live")
 &&sub.metadata?.digital_order_id===order.id&&sub.metadata?.ptg_membership==="calendar_v1"&&providerId(id(sub.customer),"cus");

export function autoRenewAvailable(env){
 return ["live","test"].includes(env.STORE_MODE)&&env.MEMBERSHIP_TIER_CHECKOUT==="yes"
  &&(env.STORE_MODE==="test"||env.MEMBERSHIP_AUTO_RENEW==="yes");
}
export const planInterval=pack=>pack.days===365?"year":"month";

// A pending reservation and the order are created in one Firestore commit;
// two clicks or two tabs cannot create independent subscriptions for one user.
export async function reserveRenewal({read,root,mode,uid,order,stripe,now}){
 const member=membershipPath(mode,uid),lock=renewAccountPath(mode,uid);
 const [membership,existing]=await Promise.all([read(member),read(lock)]);
 const previous=value(existing);
 if(previous){
  if(previous.subscriptionId){
   if(!providerId(previous.subscriptionId,"sub"))fail("Could not verify your current membership.",503);
   const sub=await stripe("subscriptions/"+previous.subscriptionId);
   if(sub.id!==previous.subscriptionId||sub.livemode!==(mode==="live")||sub.metadata?.digital_order_id!==previous.orderId)fail("Could not verify your current membership.",503);
   if(!terminal(sub.status))fail("You already have a subscription. Manage it on your Profile.");
  }else{
   const old=value(await read(renewOrderPath(mode,previous.orderId)));
   if(old?.sessionId){
    if(!new RegExp("^cs_"+mode+"_[A-Za-z0-9_]+$").test(old.sessionId))fail("Could not verify your previous checkout.",503);
    const session=await stripe("checkout/sessions/"+old.sessionId);
    if(!activeCheckout(session,old,mode))fail("Could not verify your previous checkout.",503);
    if(session.status!=="expired"){
     const subscriptionId=id(session.subscription);
     if(!providerId(subscriptionId,"sub"))fail("Resume or cancel your unfinished membership checkout.");
     const sub=await stripe("subscriptions/"+subscriptionId);
     if(!sameSub(sub,old,mode)||!terminal(sub.status))fail("You already have a membership checkout or subscription. Check it on your Profile.");
    }
   }else if(old?.status!=="canceled"&&now<Number(previous.created)+61*60000)fail("A membership checkout is already being prepared. Resume it instead of starting another.");
  }
 }
 if(timeFor(membership)>now)fail("You already have prepaid access. You can subscribe after that paid term ends.");
 return [verify(root,member,membership),write(root,lock,existing,{uid,orderId:order.id,created:now})];
}

function invoiceTerm(invoice,sub,order,mode){
 if(invoice.livemode!==(mode==="live")||invoiceSub(invoice)!==sub.id||id(invoice.customer)!==id(sub.customer)
  ||invoice.status!=="paid"||invoice.collection_method!=="charge_automatically"||invoice.currency!=="usd"
  ||invoice.automatic_tax?.status!=="complete"||invoice.subtotal!==order.pack.priceCents||!Number.isSafeInteger(invoice.total)
  ||invoice.total<invoice.subtotal||invoice.amount_paid!==invoice.total)return null;
 const line=invoice.lines?.data?.[0];
 if(invoice.lines?.data?.length!==1||invoice.lines?.has_more||line?.amount!==order.pack.priceCents||line?.currency!=="usd"
  ||(line.quantity!==1&&line.quantity_decimal!=="1"))return null;
 const detail=line.parent?.subscription_item_details;
 const item=sub.items?.data?.[0],linePrice=id(line.pricing?.price_details?.price??line.price);
 if(!item||sub.items.data.length!==1||sub.items.has_more||detail?.proration||line.proration||!providerId(item.id,"si")
  ||id(detail?.subscription_item??line.subscription_item)!==item.id||id(item.price)!==linePrice
  ||item.price?.currency!=="usd"||item.price?.unit_amount!==order.pack.priceCents||item.price?.recurring?.interval!==planInterval(order.pack)
  ||item.price?.recurring?.interval_count!==1)return null;
 const start=stripeTime(line.period?.start),end=stripeTime(line.period?.end),calendarAnchor=stripeTime(sub.billing_cycle_anchor);
 const length=end-start,year=planInterval(order.pack)==="year";
 if(!start||!end||!calendarAnchor||length<(year?364:27)*DAY||length>(year?367:32)*DAY)return null;
 return {id:invoice.id,tier:order.pack.tier,start,end,calendarAnchor,periods:year?12:1,subscriptionId:sub.id};
}

async function invoiceCharge(stripe,invoice,mode){
 const list=await stripe("invoice_payments?invoice="+encodeURIComponent(invoice.id)+"&limit=5&status=paid");
 const row=list?.data?.[0],pi=id(row?.payment?.payment_intent);
 if(list?.data?.length!==1||list.has_more||row?.status!=="paid"||id(row.invoice)!==invoice.id
  ||row.amount_paid!==invoice.total||row.payment?.type!=="payment_intent"||!providerId(pi,"pi"))
  fail("Stripe did not confirm one matching invoice payment.",503);
 const intent=await stripe("payment_intents/"+pi),chargeId=id(intent.latest_charge);
 if(intent.id!==pi||intent.livemode!==(mode==="live")||intent.status!=="succeeded"||intent.currency!=="usd"
  ||intent.amount_received!==invoice.total||!providerId(chargeId,"ch"))fail("Stripe invoice payment could not be verified.",503);
 const charge=await stripe("charges/"+chargeId);
 if(charge.id!==chargeId||id(charge.payment_intent)!==pi||charge.livemode!==(mode==="live")||charge.paid!==true
  ||charge.currency!=="usd"||charge.amount!==invoice.total)fail("Stripe charge could not be verified.",503);
 return {pi,refunded:charge.refunded===true||charge.amount_refunded>0||charge.disputed===true};
}

export async function reconcileMembershipInvoice({read,commit,root,mode,stripe,invoiceId,clock=Date.now,expectedOrder=null}){
 if(!providerId(invoiceId,"in"))return {status:"pending"};
 const invoice=await stripe("invoices/"+invoiceId);
 if(invoice.id!==invoiceId||invoice.livemode!==(mode==="live"))return {status:"ignored"};
 const subId=invoiceSub(invoice);
 if(!providerId(subId,"sub")||invoice.status!=="paid")return {status:"pending"};
 const sub=await stripe("subscriptions/"+subId),orderId=sub.metadata?.digital_order_id;
 if(sub.id!==subId||sub.metadata?.ptg_membership!=="calendar_v1"||!UUID.test(orderId||"")||expectedOrder&&orderId!==expectedOrder.id)return {status:"ignored"};
 const orderRef=renewOrderPath(mode,orderId),orderSnapshot=await read(orderRef),order=value(orderSnapshot);
 if(!order?.autoRenew||!sameSub(sub,order,mode)||order.mode!==mode||!order.pack?.tier)return {status:"ignored"};
 // Old checkout snapshots remain authoritative even when advertised prices change.
 validatePack(order.pack,{allowPreviousAnnualPrice:true});
 const term=invoiceTerm(invoice,sub,order,mode);
 if(!term)fail("Invoice amount, membership or billing dates did not match the purchase.");
 const member=membershipPath(mode,order.uid),lock=renewAccountPath(mode,order.uid),receipt=invoicePath(mode,invoiceId);
 for(let attempt=0;attempt<5;attempt++){
  const [document,ownership,priorReceipt,currentOrder]=await Promise.all([read(member),read(lock),read(receipt),read(orderRef)]);
  const holder=value(ownership),previous=value(priorReceipt);
  if(previous?.status==="refund_review")return {status:"refund_review"};
  if(holder?.orderId!==orderId||holder.subscriptionId&&holder.subscriptionId!==subId){
   // A late replay or refund must not reach a replacement subscription.
   if(!previous)return {status:"ignored"};
  }
  const payment=await invoiceCharge(stripe,invoice,mode);
  if(previous&&!payment.refunded)return {status:"fulfilled"};
  if(previous&&previous.pi!==payment.pi)fail("Invoice payment changed.",409);
  const fields=payment.refunded?revokeCalendarTerm(document?.fields,invoiceId,clock()):
   paidCalendarTerm(document?.fields,term,clock());
  const pPath=paymentPath(mode,payment.pi),pDoc=await read(pPath),pValue=value(pDoc);
  if(pValue&&pValue.invoiceId!==invoiceId)fail("Stripe payment is already bound to another invoice.");
  const state=payment.refunded?"refund_review":"fulfilled";
  const writes=[write(root,receipt,priorReceipt,{orderId,subscriptionId:subId,invoiceId,pi:payment.pi,status:state})];
  if(!pDoc)writes.push(write(root,pPath,null,{invoiceId,orderId}));
  if(fields)writes.push({update:{name:root+"/"+member,fields},currentDocument:pre(document)});
  if(holder?.orderId===orderId){
   writes.push(write(root,lock,ownership,{...holder,subscriptionId:subId}));
   const current=value(currentOrder);
   if(current?.status==="pending")writes.push(write(root,orderRef,currentOrder,{...current,status:state,fulfilledAt:payment.refunded?null:clock(),subscriptionId:subId}));
  }
  if(await commit(writes))return {status:state};
 }
 fail("Membership renewal encountered a concurrent change. Please retry.",503);
}

export async function recoverRecurringCheckout(ctx,order,session){
 if(!activeCheckout(session,order,ctx.mode))fail("Subscription checkout does not match the purchase.");
 if(session.status!=="complete"||session.payment_status!=="paid")return {status:"pending"};
 const subscriptionId=id(session.subscription);
 if(!providerId(subscriptionId,"sub"))return {status:"pending"};
 const sub=await ctx.stripe("subscriptions/"+subscriptionId);
 if(sub.id!==subscriptionId||!sameSub(sub,order,ctx.mode))fail("Could not verify the Stripe subscription.");
 const invoiceId=id(session.invoice??sub.latest_invoice);
 return reconcileMembershipInvoice({...ctx,invoiceId,expectedOrder:order});
}

export async function recurringRefund(ctx,pi){
 if(!providerId(pi,"pi"))return null;
 const receipt=value(await ctx.read(paymentPath(ctx.mode,pi)));
 if(receipt?.invoiceId)return reconcileMembershipInvoice({...ctx,invoiceId:receipt.invoiceId});
 // Refunds can race the first invoice webhook. Resolve the PaymentIntent
 // through Stripe rather than granting a refunded invoice during that race.
 if(!ctx.renewalsEnabled)return null;
 const params=new URLSearchParams({"payment[type]":"payment_intent","payment[payment_intent]":pi,limit:"5"});
 const list=await ctx.stripe("invoice_payments?"+params);
 const invoiceId=id(list?.data?.find(row=>id(row.payment?.payment_intent)===pi)?.invoice);
 return providerId(invoiceId,"in")?reconcileMembershipInvoice({...ctx,invoiceId}):null;
}

export async function recurringAccount(ctx,{cancel=false}={}){
 const {read,mode,uid,stripe}=ctx,member=await read(membershipPath(mode,uid)),holder=value(await read(renewAccountPath(mode,uid)));
 const paidThrough=timeFor(member);
 const none={subscription:null,paidThrough:Number.isFinite(paidThrough)?paidThrough:null};
 if(!holder)return none;
 const order=value(await read(renewOrderPath(mode,holder.orderId)));
 if(order?.uid!==uid||!order.autoRenew||order.mode!==mode)fail("Membership does not belong to this account.",403);
 let sid=holder.subscriptionId;
 if(order.status==="canceled")return none;
 if(!sid&&order.sessionId){
  const session=await stripe("checkout/sessions/"+order.sessionId);
  if(!activeCheckout(session,order,mode))fail("Membership checkout could not be verified.");
  sid=id(session.subscription);
 }
 if(!providerId(sid,"sub")){
  return order.status==="pending"?{...none,checkout:{id:order.id,packId:order.pack.id,expectedPriceCents:order.pack.priceCents,
   checkoutSurface:"elements",autoRenewConsent:true}}:none;
 }
 let sub=await stripe("subscriptions/"+sid);
 if(sub.id!==sid||!sameSub(sub,order,mode))fail("Stripe subscription does not match the account.",403);
 if(cancel&&!terminal(sub.status)&&!sub.cancel_at_period_end){
  // Stripe stops automatic retry collection when an unpaid subscription is
  // canceled. The local verified paid-through grant is intentionally untouched.
  const unpaid=["past_due","unpaid","incomplete","paused"].includes(sub.status);
  sub=unpaid?await stripe("subscriptions/"+sid,{prorate:"false",invoice_now:"false"},undefined,"DELETE")
    :await stripe("subscriptions/"+sid,{cancel_at_period_end:"true"});
  if(sub.id!==sid||!sameSub(sub,order,mode)||!sub.cancel_at_period_end&&!terminal(sub.status))fail("Stripe did not confirm cancellation. Please check again.",503);
 }
 const end=stripeTime(sub.items?.data?.[0]?.current_period_end??sub.current_period_end);
 // A member checking Profile can repair a delayed paid-invoice webhook.
 // Never make cancellation depend on invoice reconciliation succeeding.
 const latest=id(sub.latest_invoice);
 if(!cancel&&sub.status==="active"&&end>(none.paidThrough??0)&&providerId(latest,"in")){
  try{
   const result=await reconcileMembershipInvoice({...ctx,invoiceId:latest,expectedOrder:order});
   if(result.status==="fulfilled"){
    const paid=timeFor(await read(membershipPath(mode,uid)));
    if(Number.isFinite(paid))none.paidThrough=paid;
   }
  }catch{/* Keep the last verified paid-through date and leave cancellation available. */}
 }
 return {...none,subscription:{tier:order.pack.tier,interval:planInterval(order.pack),status:sub.status,
  autoRenew:!terminal(sub.status)&&!sub.cancel_at_period_end&&!(sub.cancel_at>0),periodEnd:end||null}};
}

export async function abandonRecurringCheckout({read,commit,root,mode,uid,stripe},orderId){
 if(!UUID.test(orderId||""))fail("Invalid checkout reference.",400);
 const path=renewOrderPath(mode,orderId),doc=await read(path),order=value(doc);
 if(order?.uid!==uid||!order.autoRenew||order.mode!==mode)fail("Checkout does not belong to this account.",403);
 if(order.status==="canceled")return {status:"canceled"};
 if(order.status!=="pending")fail("This checkout may have been paid. Check payment before starting another.");
 if(order.sessionId){
  let session=await stripe("checkout/sessions/"+order.sessionId);
  if(!activeCheckout(session,order,mode))fail("Could not verify your membership checkout.");
  if(session.status==="open")session=await stripe("checkout/sessions/"+order.sessionId+"/expire",{});
  if(!activeCheckout(session,order,mode)||session.status!=="expired")fail("This checkout may have been paid. Check payment before starting another.");
 }
 if(!await commit([write(root,path,doc,{...order,status:"canceled"})]))fail("Checkout changed. Check payment and retry if needed.");
 return {status:"canceled"};
}
