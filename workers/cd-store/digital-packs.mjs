import {autoRenewAvailable,planInterval,reserveRenewal,reconcileMembershipInvoice,recoverRecurringCheckout,recurringRefund,recurringAccount,abandonRecurringCheckout} from "./membership-renewals.mjs";
import {membershipPack} from "../../script/membership-tiers.mjs";
import {scheduledMembership} from "../../script/membership-schedule.mjs";
import {tierProducts,grantPurchase,revokePurchase,fieldsToState} from "./membership-fulfillment.mjs";
import {accessToken,verifyFirebaseIdentity} from "./rewards.js";
import {COIN_PACKS} from "../../script/axolotl-civilisation-shop-core.mjs";
import {validatePack,validateCatalog,receiptMatches} from "../../script/digital-packs-core.mjs";
import {creativeTopupOffer,topupEnabled,TOPUP_ID,validateCreativeSnapshot} from "./creative-topups.mjs";
import {balance as creativeCreditBalance,history as creativeCreditHistory,recordPurchasedCredits,revokePurchasedCredits,requireCreativeLedgerMode} from "../ai/creative-access.mjs";
import {activeMembershipStaff} from "../../script/staff-membership-core.mjs";
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const elementsKey=(key,mode)=>typeof key==="string"&&key.startsWith("pk_"+mode+"_");
const sessionOK=(id,mode="live")=>typeof id==="string"&&new RegExp("^cs_"+mode+"_[A-Za-z0-9_]+$").test(id);
const text=stringValue=>({stringValue}),num=n=>({integerValue:String(n)}),ts=n=>({timestampValue:new Date(n).toISOString()});
const val=(doc,k)=>doc?.fields?.[k]?.stringValue;
const validCheckoutEmail=e=>typeof e==="string"&&e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const unpack=doc=>doc?JSON.parse(val(doc,"payload")):null;
const pre=d=>d?{updateTime:d.updateTime}:{exists:false};
const jsonWrite=(root,path,data,old,extra={})=>({update:{name:root+"/"+path,fields:{payload:text(JSON.stringify(data)),...extra}},currentDocument:pre(old)});
const active=d=>d?.updateTime&&(val(d,"status")||"active")==="active"&&val(d,"role")!=="banned";
const catalogPath=mode=>mode==="test"?"digitalTestPackConfig/catalog":"digitalPackConfig/catalog";
const orderPath=(id,mode)=> (mode==="test"?"digitalTestOrders/":"digitalOrders/")+id;
const configured=env=>["test","live"].includes(env.STORE_MODE)&&(env.STORE_MODE==="test"||env.LIVE_READY==="yes")&&env.REWARD_FIREBASE_PROJECT===env.FIREBASE_PROJECT&&!!env.FIREBASE_PROJECT&&env.STRIPE_SECRET_KEY?.startsWith("sk_"+env.STORE_MODE+"_");
async function storage(env){
 if(!configured(env))fail("Digital store is not configured for this environment.",503);
 if(env.MEMBERSHIP_TIER_CHECKOUT==="yes"&&!/^txcd_\d{8}$/.test(env.MEMBERSHIP_TIER_TAX_CODE||""))fail("Membership tier checkout is not configured for this environment.",503);
 const token=await accessToken(env,env.FIREBASE_PROJECT),root="projects/"+env.FIREBASE_PROJECT+"/databases/(default)/documents",url="https://firestore.googleapis.com/v1/"+root,headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const read=async path=>{const r=await fetch(url+"/"+path.split("/").map(encodeURIComponent).join("/"),{headers});if(r.status===404)return null;if(!r.ok)fail("Digital store storage unavailable.",503);return r.json();};
 const commit=async writes=>{const r=await fetch(url+":commit",{method:"POST",headers,body:JSON.stringify({writes})});if(r.ok)return true;const e=await r.json().catch(()=>({}));if([409,412].includes(r.status)||["ABORTED","FAILED_PRECONDITION","ALREADY_EXISTS"].includes(e.error?.status))return false;fail("Digital store save not confirmed.",503);};
 return {root,read,commit,mode:env.STORE_MODE,renewalsEnabled:autoRenewAvailable(env),taxCode:env.MEMBERSHIP_TIER_CHECKOUT==="yes"?env.MEMBERSHIP_TIER_TAX_CODE:null,
  creativeDb:env.CREATIVE_DB,creditTaxCode:topupEnabled(env)?env.CREATIVE_TOPUP_TAX_CODE:null};
}
// Test entries override matching live IDs without hiding later live additions.
const mergedCatalog=(live,test)=>[...new Map([...validateCatalog(live??[]),...validateCatalog(test??[])].map(p=>[p.id,p])).values()];
const catalog=async(read,mode="live")=>{
 const live=unpack(await read(catalogPath("live")));
 if(mode!=="test")return validateCatalog(live??[]);
 return mergedCatalog(live,unpack(await read(catalogPath("test"))));
};
// The new offers inherit the live Star Coin SKU's existing tax treatment.
export function withCivilisationCoinOffers(packs){
 const anchor=packs.find(p=>p.kind==="coins"&&p.coins===10000&&p.priceCents===499&&p.active);
 if(!anchor)return packs;
 const offers=COIN_PACKS.filter(p=>p.id&&!packs.some(existing=>existing.id===p.id||existing.kind==="coins"&&existing.coins===p.coins));
 return [...packs,...offers.map(p=>validatePack({...p,kind:"coins",active:true,taxCode:anchor.taxCode,description:p.name+" for your shared account wallet."}))];
}
export async function digitalAdminAction({read,commit,root,uid,input,mode="live"}){
 const account=await read("users/"+uid);
 if(!active(account)||val(account,"role")!=="owner")fail("Owner access required.",403);
 if(input.action==="list")return {packs:withCivilisationCoinOffers(await catalog(read,mode))};
 if(input.action==="order"){
  if(!UUID.test(input.id||""))fail("Invalid purchase reference.");
  const order=unpack(await read(orderPath(input.id,mode)));if(!order)fail("Purchase not found.",404);
  return {order:{id:order.id,uid:order.uid,pack:order.pack,created:order.created,status:order.status,sessionId:order.sessionId||null,refundReview:!!order.refundReview,fulfilledAt:order.fulfilledAt||null}};
 }
 if(input.action!=="save")fail("Unknown pack action.");
 const pack=validatePack(input.pack);
 for(let attempt=0;attempt<4;attempt++){
  const path=catalogPath(mode),old=await read(path),packs=validateCatalog(unpack(old)??[]),index=packs.findIndex(p=>p.id===pack.id);
  if(index<0)packs.push(pack);else packs[index]=pack;
  validateCatalog(packs);
  if(await commit([{verify:root+"/users/"+uid,currentDocument:pre(account)},jsonWrite(root,path,packs,old)]))return {packs:withCivilisationCoinOffers(await catalog(read,mode))};
 }
 fail("Catalog changed. Reload and retry.",409);
}
function purchasable(packs,taxCode){
 packs=withCivilisationCoinOffers(packs);
 const defaults=tierProducts(taxCode);
 const current=packs.map(pack=>pack.tier?{...pack,priceCents:membershipPack(pack.tier,pack.days===365).priceCents}:pack);
 if(!defaults.length)return current;
 // The configured public tier products replace legacy membership SKUs for new
 // orders. The existing admin catalog can override copy/activation of a SKU.
 return [...new Map([...defaults,...current.filter(p=>p.kind!=="membership"||p.tier)].map(p=>[p.id,p])).values()];
}
export async function digitalStart({read,commit,root,uid,input,stripe,origin,clock=Date.now,mode="live",taxCode=null,publishableKey=null,email=null,renewalsEnabled=false,creativeDb=null,creditTaxCode=null}){
 if(!UUID.test(input.id||""))fail("Invalid checkout reference.");
 const user="users/"+uid,account=await read(user);if(!active(account))fail("Active verified account required.",403);
 const path=orderPath(input.id,mode);let doc=await read(path),order=unpack(doc);
 if(!order){
  let pack;const guards=[];
  if(input.packId===TOPUP_ID){
   if(!creditTaxCode)fail("Creative Credit purchases are not available yet.",503);
   await requireCreativeLedgerMode(creativeDb,mode);
   const offer=await creativeTopupOffer({account,uid,read,mode,taxCode:creditTaxCode,now:clock()});
   pack=offer.pack;
   if(!pack)fail("Extra Creative Credits are only available to Aqualily, Marina, or staff.",403);
   if(input.expectedPriceCents!==pack.priceCents||input.expectedCredits!==pack.credits)
    fail("Your Creative Credit offer changed. Refresh before continuing.",409);
   if(offer.memberPath)guards.push({verify:root+"/"+offer.memberPath,currentDocument:pre(offer.member)});
   if(input.checkoutSurface!=="elements")fail("Use the Creative Credits payment form.");
  }else{
   const livePath=catalogPath("live"),testPath=catalogPath("test"),live=await read(livePath),sandbox=mode==="test"?await read(testPath):null;
   const available=mode==="test"?mergedCatalog(unpack(live),unpack(sandbox)):validateCatalog(unpack(live)||[]);
   pack=purchasable(available,taxCode).find(p=>p.id===input.packId&&p.active);
   guards.push({verify:root+"/"+livePath,currentDocument:pre(live)},...(mode==="test"?[{verify:root+"/"+testPath,currentDocument:pre(sandbox)}]:[]));
  }
  if(!pack)fail("Pack no longer available.",404);
  if(input.expectedPriceCents!==undefined&&input.expectedPriceCents!==pack.priceCents)fail("Price changed. Refresh to see the current price before buying.",409);
  const elements=input.checkoutSurface==="elements";
  if(elements&&(!["membership","creative"].includes(pack.kind)||!elementsKey(publishableKey,mode)||!validCheckoutEmail(email)))fail("Integrated checkout is unavailable.",503);
  const autoRenew=renewalsEnabled&&pack.kind==="membership"&&!!pack.tier;
  if(autoRenew&&(!elements||input.autoRenewConsent!==true))fail("Confirm the automatic renewal terms before you subscribe.",400);
  if(!autoRenew&&input.autoRenewConsent===true)fail("This store cannot create a recurring subscription yet.",503);
  const now=clock();
  order={id:input.id,uid,pack,created:now,status:"pending",sessionId:null,mode,...(elements?{checkoutSurface:"elements"}:{}),...(autoRenew?{autoRenew:true,renewalConsentAt:now}:{})};
  const reservation=autoRenew?await reserveRenewal({read,root,mode,uid,order,stripe,now}):[];
  if(!await commit([{verify:root+"/"+user,currentDocument:pre(account)},...guards,...reservation,jsonWrite(root,path,order,null)]))fail("Checkout changed. Retry the same reference.",409);
  doc=await read(path);order=unpack(doc);
 }
 if(order.uid!==uid||order.pack.id!==input.packId)fail("Checkout belongs to another purchase.",403);
 if(order.status!=="pending")return {id:order.id,status:order.status};
 if(order.pack.kind==="creative"){
  if(!creditTaxCode)fail("Creative Credit purchases are not available yet.",503);
  await requireCreativeLedgerMode(creativeDb,mode);
 }
 const elements=order.checkoutSurface==="elements";
 if(elements&&!elementsKey(publishableKey,mode))fail("Integrated membership checkout is unavailable.",503);
 let session;
 if(order.sessionId)session=await stripe("checkout/sessions/"+order.sessionId);
 else{
  if(clock()-order.created>15*60*1000)fail("Checkout reference expired. Start a new purchase.",409);
  // Prices and quantities come only from the persisted pack snapshot.
  const returnPage=order.pack.kind==="creative"?"creative-credits.html":order.pack.kind==="membership"?"upgrade-membership.html":"star-coin-store.html",prefix=origin==="https://princess8815.github.io"?"/PrincessTGMusic":"";
  const returnUrl=origin+prefix+"/pages/"+returnPage+"?digitalReturn="+order.id+"&session_id={CHECKOUT_SESSION_ID}";
  // The pinned Endive Checkout Sessions API supports an allowlist, not payment_method_types.
  const base="line_items[0][price_data]",params={mode:order.autoRenew?"subscription":"payment","allowed_payment_method_types[0]":"card","automatic_tax[enabled]":"true",billing_address_collection:elements?"auto":"required",client_reference_id:order.id,
   ...(elements?{ui_mode:"elements",return_url:returnUrl,"adaptive_pricing[enabled]":"false",customer_email:email}:{success_url:returnUrl,cancel_url:origin+prefix+"/pages/"+returnPage+"?digitalCancel="+order.id}),
   "metadata[digital_order_id]":order.id,
   ...(order.autoRenew?{"subscription_data[metadata][digital_order_id]":order.id,"subscription_data[metadata][ptg_membership]":"calendar_v1",
    [base+"[recurring][interval]"]:planInterval(order.pack)}:{"payment_intent_data[metadata][digital_order_id]":order.id}),
   "line_items[0][quantity]":"1",[base+"[currency]"]:"usd",[base+"[unit_amount]"]:String(order.pack.priceCents),[base+"[tax_behavior]"]:"exclusive",
   [base+"[product_data][name]"]:order.pack.name,[base+"[product_data][description]"]:order.pack.description,[base+"[product_data][tax_code]"]:order.pack.taxCode,
   expires_at:String(Math.floor(order.created/1000)+3600)};
  if(elements&&!validCheckoutEmail(email))fail("Use a verified email to resume this checkout.",403);
  session=await stripe("checkout/sessions",params,"digital-"+order.id);
  if(!sessionOK(session.id,mode)||session.livemode!==(mode==="live")||session.client_reference_id!==order.id)fail("Stripe checkout could not be verified.",502);
  const next={...order,sessionId:session.id};
  if(!await commit([jsonWrite(root,path,next,doc)])){
   const fresh=unpack(await read(path));if(fresh?.sessionId!==session.id)fail("Checkout save not confirmed. Retry the same reference.",503);
  }
 }
 if(elements&&(!sessionOK(session?.id,mode)||session.livemode!==(mode==="live")||session.client_reference_id!==order.id||session.metadata?.digital_order_id!==order.id||session.ui_mode!=="elements"||session.mode!==(order.autoRenew?"subscription":"payment")))fail("Stripe checkout could not be verified.",502);
 if(session.status==="complete")return {id:order.id,status:"processing",sessionId:session.id};
 if(session.status!=="open")return {id:order.id,status:"expired"};
 if(elements){
  if(typeof session.client_secret!=="string"||!session.client_secret.startsWith(session.id+"_secret_"))fail("Stripe payment form could not be loaded.",502);
  return {id:order.id,status:"pending",surface:"elements",clientSecret:session.client_secret,publishableKey,mode,sessionId:session.id,packName:order.pack.name,priceCents:order.pack.priceCents,autoRenew:order.autoRenew===true,interval:order.autoRenew?planInterval(order.pack):null};
 }
 if(typeof session.url!=="string"||!session.url.startsWith("https://checkout.stripe.com/"))return {id:order.id,status:"expired"};
 return {id:order.id,status:"pending",url:session.url,sessionId:session.id};
}
export async function fulfillDigital({read,commit,root,id,session,intent,refunded=false,clock=Date.now,mode="live",creativeDb=null}){
 if(!UUID.test(id||""))fail("Invalid digital order reference.");
 const path=orderPath(id,mode);
 for(let attempt=0;attempt<5;attempt++){
  const doc=await read(path),order=unpack(doc);if(!order)fail("Digital order unavailable.",503);
  // Only a Stripe-created, paid session bound to this order can fulfill it.
  // Recover a session binding if webhook races the checkout creation response.
  if(!order.sessionId&&sessionOK(session?.id,mode)&&session.metadata?.digital_order_id===id&&session.client_reference_id===id)order.sessionId=session.id;
  if((order.mode||"live")!==mode||!receiptMatches(order,session,intent,mode))fail("Digital payment details do not match.",409);
  const creative=order.pack.kind==="creative"?validateCreativeSnapshot(order.pack):null;
  const receipt=creative?{receipt:"stripe:"+mode+":"+order.id,uid:order.uid,units:creative.credits,now:clock()}:null;
  if(refunded){
   if(order.refundReview)return {status:"refund_review"};
   if(creative){
    await requireCreativeLedgerMode(creativeDb,mode);
    await revokePurchasedCredits(creativeDb,receipt);
   }
   const changes=[jsonWrite(root,path,{...order,refundReview:true,status:"refund_review"},doc)];
   if(order.status==="fulfilled"&&order.pack.kind==="membership"){
    const member=(mode==="test"?"digitalTestMemberships/":"memberships/")+order.uid;
    const record=await read(member),fields=revokePurchase(record?.fields,id,clock());
    if(fields)changes.push({update:{name:root+"/"+member,fields},currentDocument:pre(record)});
   }
   if(await commit(changes))return {status:"refund_review"};
   continue;
  }
  if(order.status==="fulfilled"||order.refundReview)return {status:order.status};
  if(creative){
   const userPath="users/"+order.uid,account=await read(userPath);
   if(!active(account)){
    if(await commit([jsonWrite(root,path,{...order,refundReview:true,status:"refund_review"},doc)]))return {status:"refund_review"};
    continue;
   }
   await requireCreativeLedgerMode(creativeDb,mode);
   // D1's immutable order key makes retries safe even if the Firestore write
   // conflicts. Refund tombstones prevent a delayed event from re-adding it.
   const result=await recordPurchasedCredits(creativeDb,receipt);
   const status=result.revoked?"refund_review":"fulfilled";
   if(await commit([{verify:root+"/"+userPath,currentDocument:pre(account)},jsonWrite(root,path,{...order,status,...(result.revoked?{refundReview:true}:{fulfilledAt:clock()})},doc)]))
    return {status};
   continue;
  }
  const user="users/"+order.uid,member=(mode==="test"?"digitalTestMemberships/":"memberships/")+order.uid,wallet=mode==="test"?"digitalTestWallets/"+order.uid:user+"/wallets/starCoins";
  const [account,memberDoc,walletDoc]=await Promise.all([read(user),read(member),read(wallet)]);
  if(!account||val(account,"status")==="archived"){
   if(await commit([jsonWrite(root,path,{...order,refundReview:true,status:"refund_review"},doc)]))return {status:"refund_review"};continue;
  }
  const now=clock(),pack=validatePack(order.pack,{allowPreviousAnnualPrice:true}),writes=[{verify:root+"/"+user,currentDocument:pre(account)}];
  if(pack.kind==="membership"){
   const fields=grantPurchase(memberDoc?.fields,pack,order.id,now);
   writes.push({update:{name:root+"/"+member,fields},currentDocument:pre(memberDoc)});
  }else{
   const balance=Number(walletDoc?.fields?.balance?.integerValue||0);
   if(!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(balance+pack.coins))fail("Wallet unavailable.",503);
   writes.push({update:{name:root+"/"+wallet,fields:{currency:text("starCoins"),balance:num(balance+pack.coins)}},updateMask:{fieldPaths:["currency","balance"]},currentDocument:pre(walletDoc)});
  }
  writes.push(jsonWrite(root,path,{...order,status:"fulfilled",fulfilledAt:now},doc));
  if(await commit(writes))return {status:"fulfilled"};
 }
 fail("Purchase fulfillment conflicted. Retry.",503);
}
async function verifySession(session,stripe,mode="live"){
 if(!sessionOK(session?.id,mode)||typeof session.payment_intent!=="string"||!/^pi_[A-Za-z0-9]+$/.test(session.payment_intent))fail("Payment is not complete.",409);
 const intent=await stripe("payment_intents/"+session.payment_intent);
 const charge=typeof intent.latest_charge==="string"&&/^ch_[A-Za-z0-9]+$/.test(intent.latest_charge)?await stripe("charges/"+intent.latest_charge):null;
 if(!charge||charge.payment_intent!==intent.id||charge.paid!==true||charge.amount!==session.amount_total)fail("Payment verification unavailable.",503);
 return {intent,refunded:charge.refunded===true||charge.amount_refunded>0||charge.disputed===true};
}
export async function digitalEndpoint(env,input,stripe,origin){
 const s=await storage(env),action=input?.action,mode=s.mode;
 if(action==="catalog")return {mode,membershipPayment:elementsKey(env.STRIPE_PUBLISHABLE_KEY,mode)?"elements":null,membershipAutoRenew:s.renewalsEnabled,packs:purchasable(await catalog(s.read,mode),s.taxCode).filter(p=>p.active).map(({taxCode,...p})=>p)};
 const {uid,email}=await verifyFirebaseIdentity(env.FIREBASE_PROJECT,input?.idToken,true,true);
 if(["creativeCatalog","creativeWallet","creativeHistory"].includes(action)){
  const account=await s.read("users/"+uid);
  if(!active(account))fail("Active verified account required.",403);
  if(action==="creativeCatalog"){
   const ready=!!s.creditTaxCode&&elementsKey(env.STRIPE_PUBLISHABLE_KEY,mode);
   if(!ready)return {mode,ready:false,packs:[]};
   await requireCreativeLedgerMode(s.creativeDb,mode);
   const offer=await creativeTopupOffer({account,uid,read:s.read,mode,taxCode:s.creditTaxCode,now:Date.now()});
   if(!offer.pack)return {mode,ready:true,packs:[]};
   const {taxCode,...pack}=offer.pack;return {mode,ready:true,packs:[pack]};
  }
  await requireCreativeLedgerMode(s.creativeDb,mode);
  if(action==="creativeHistory"){
   const before=input.before??Number.MAX_SAFE_INTEGER,beforeId=input.beforeId??"";
   if(!Number.isSafeInteger(before)||before<0||typeof beforeId!=="string"||beforeId.length>120)fail("Invalid history cursor.");
   return {...await creativeCreditHistory(s.creativeDb,{uid},{before,beforeId}),mode};
  }
  const staff=activeMembershipStaff({role:val(account,"role"),status:val(account,"status")});
  const member=fieldsToState((await s.read((mode==="test"?"digitalTestMemberships/":"memberships/")+uid))?.fields);
  return {...await creativeCreditBalance(s.creativeDb,{uid,staff,...member,tier:scheduledMembership(member).tier}),mode};
 }
 if(["list","save","order"].includes(action))return {...await digitalAdminAction({...s,uid,input}),mode};
 if(action==="start")return digitalStart({...s,uid,input,stripe,origin,publishableKey:env.STRIPE_PUBLISHABLE_KEY,email});
 if(action==="abandonRecurringCheckout")return abandonRecurringCheckout({...s,uid,stripe},input.id);
 if(action==="subscription"||action==="cancelAutoRenewal"){
  if(action==="cancelAutoRenewal"&&input.confirmed!==true)fail("Confirm that you want to cancel auto-renew.");
  return recurringAccount({...s,uid,stripe},{cancel:action==="cancelAutoRenewal"});
 }
 if(action==="testBalance"&&mode==="test"){const account=await s.read("users/"+uid);if(!active(account))fail("Active account required.",403);const [m,v]=await Promise.all([s.read("digitalTestMemberships/"+uid),s.read("digitalTestWallets/"+uid)]);return {expiresAt:m?.fields?.expiresAt?.timestampValue||null,tier:scheduledMembership(fieldsToState(m?.fields)).tier,balance:Number(v?.fields?.balance?.integerValue||0),mode};}
 if(action==="status"){
  if(!UUID.test(input.id||""))fail("Invalid purchase reference.");
  const order=unpack(await s.read(orderPath(input.id,mode)));if(!order||order.uid!==uid)fail("Purchase not found.",404);
  if(["refund_review","canceled"].includes(order.status))return {status:order.status};
  const sid=order.sessionId||input.sessionId;
  if(!sessionOK(sid,mode))return {status:order.status};
  const session=await stripe("checkout/sessions/"+sid);
  if(session.metadata?.digital_order_id!==order.id||session.client_reference_id!==order.id)fail("Purchase does not match.",403);
  if(session.status==="expired")return {status:"expired"};
  if(session.status!=="complete"||session.payment_status!=="paid")return {status:"pending"};
  if(order.autoRenew)return recoverRecurringCheckout({...s,stripe},order,session);
  return fulfillDigital({...s,id:order.id,session,...await verifySession(session,stripe,mode)});
 }
 fail("Unknown digital store action.");
}
export async function digitalWebhook(env,stripe,sessionId){
 const mode=env.STORE_MODE;if(!configured(env)||!sessionOK(sessionId,mode))return;
 const session=await stripe("checkout/sessions/"+sessionId),id=session.metadata?.digital_order_id;
 if(!UUID.test(id||""))return;
 if(session.status!=="complete"||session.payment_status!=="paid")return;
 const s=await storage(env);
 if(session.mode==="subscription"){
  const order=unpack(await s.read(orderPath(id,mode)));
  if(order?.autoRenew)return recoverRecurringCheckout({...s,stripe},order,session);
  return;
 }
 return fulfillDigital({...s,id,session,...await verifySession(session,stripe,mode)});
}
export async function digitalIntentWebhook(env,stripe,intent){
 const mode=env.STORE_MODE;if(!configured(env)||!UUID.test(intent?.metadata?.digital_order_id||""))return;
 const s=await storage(env),order=unpack(await s.read(orderPath(intent.metadata.digital_order_id,mode)));
 if(!order)fail("Digital order unavailable.",503);
 if(order.sessionId){const session=await stripe("checkout/sessions/"+order.sessionId);if(session.status!=="complete"||session.payment_status!=="paid")fail("Digital checkout completion pending.",503);return fulfillDigital({...s,id:order.id,session,...await verifySession(session,stripe,mode)});}
 // A checkout session webhook or customer return handles the rare binding race.
 fail("Digital checkout binding pending.",503);
}

export async function digitalRecurringInvoiceWebhook(env,stripe,invoiceId){
 if(!configured(env))return;
 const s=await storage(env);
 return reconcileMembershipInvoice({...s,stripe,invoiceId});
}
export async function digitalRecurringRefundWebhook(env,stripe,intentId){
 if(!configured(env))return;
 const s=await storage(env);
 return recurringRefund({...s,stripe},intentId);
}
