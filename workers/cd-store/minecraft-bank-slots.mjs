import {accessToken,verifyFirebaseIdentity} from "./rewards.js";
export const BANK_PRICE=500,BANK_SLOTS=50,BANK_MAX_UNITS=20;
const MAX_EXTRA=Math.floor((2147483647-800)/BANK_SLOTS)*BANK_SLOTS;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const uint=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const checkoutId=v=>typeof v==="string"&&/^cs_live_[A-Za-z0-9_]+$/.test(v);
const intentId=v=>typeof v==="string"&&/^pi_[A-Za-z0-9]+$/.test(v);
const chargeId=v=>typeof v==="string"&&/^ch_[A-Za-z0-9]+$/.test(v);
export const bankEntitlementsEnabled=e=>e.STORE_MODE==="live"&&!!e.ORDERS&&!!e.FIREBASE_PROJECT&&e.REWARD_FIREBASE_PROJECT===e.FIREBASE_PROJECT&&e.MINECRAFT_BANK_ENTITLEMENTS_ENABLED==="yes";
export const bankCheckoutEnabled=e=>bankEntitlementsEnabled(e)&&e.MINECRAFT_LINK_ENABLED==="yes"&&e.MINECRAFT_PROFILE_ENABLED==="yes"&&e.MINECRAFT_MEMBERSHIP_ENABLED==="yes"&&e.MINECRAFT_BANK_CHECKOUT_ENABLED==="yes"&&e.MINECRAFT_BANK_TAX_READY==="yes"&&/^txcd_\d{8}$/.test(e.MINECRAFT_BANK_TAX_CODE||"")&&e.LIVE_READY==="yes"&&e.STRIPE_SECRET_KEY?.startsWith("sk_live_")&&e.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_");
const order=(e,id)=>e.ORDERS.prepare("SELECT * FROM minecraft_bank_slot_orders WHERE id=?").bind(id).first();
export async function purchasedBankSlots(env,uid){
 if(!bankEntitlementsEnabled(env))return 0;
 const row=await env.ORDERS.prepare("SELECT COALESCE(SUM(units),0) AS units FROM minecraft_bank_slot_orders WHERE uid=? AND status='paid'").bind(uid).first();
 const units=Number(row?.units??0);
 if(!uint(units,0,Math.floor(MAX_EXTRA/BANK_SLOTS)))fail("Bank entitlement unavailable.",503);
 return units*BANK_SLOTS;
}
async function readAccount(env,uid){
 const token=await accessToken(env,env.FIREBASE_PROJECT);
 const r=await fetch("https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(env.FIREBASE_PROJECT)+"/databases/(default)/documents/users/"+encodeURIComponent(uid),{headers:{Authorization:"Bearer "+token}});
 if(r.status===404)return null;if(!r.ok)fail("Account unavailable.",503);return r.json();
}
const active=account=>!!account&&(account.fields?.status?.stringValue||"active")==="active"&&account.fields?.role?.stringValue!=="banned";
const linked=async(e,uid)=>{
 const {results=[]}=await e.ORDERS.prepare("SELECT edition FROM minecraft_links WHERE uid=? LIMIT 2").bind(uid).all();
 return results.some(r=>r.edition==="java"&&e.MINECRAFT_LINK_JAVA==="yes"||r.edition==="bedrock"&&e.MINECRAFT_LINK_BEDROCK==="yes");
};
export async function bankSlotsEndpoint(env,input,stripe,origin,{identity=verifyFirebaseIdentity,account=readAccount,now=Date.now()}={}){
 if(env.STORE_MODE!=="live"||!env.FIREBASE_PROJECT||env.REWARD_FIREBASE_PROJECT!==env.FIREBASE_PROJECT)fail("Minecraft bank purchases are unavailable.",503);
 if(!input||!["status","start"].includes(input.action)||Object.keys(input).some(k=>!["action","idToken","id","units"].includes(k)))fail("Invalid bank purchase.");
 const {uid}=await identity(env.FIREBASE_PROJECT,input.idToken,true,true);
 if(!uid||!active(await account(env,uid)))fail("Verified active account required.",403);
 const ready=!!bankCheckoutEnabled(env);
 if(!bankEntitlementsEnabled(env))return {ready:false,linked:false,extraSlots:null,priceCents:BANK_PRICE,slotsPerPack:BANK_SLOTS};
 const hasLink=await linked(env,uid),extraSlots=await purchasedBankSlots(env,uid);
 const status={ready,linked:hasLink,extraSlots,priceCents:BANK_PRICE,slotsPerPack:BANK_SLOTS,maxUnits:BANK_MAX_UNITS};
 if(input.action==="status")return status;
 if(!ready)fail("Bank slot purchases are Coming Soon.",503);
 if(!hasLink)fail("Link and verify your Minecraft account before purchase.",409);
 if(origin!=="https://princesstg-creations.com"||!uuid(input.id)||!uint(input.units,1,BANK_MAX_UNITS))fail("Invalid bank slot checkout.");
 if(extraSlots+input.units*BANK_SLOTS>MAX_EXTRA)fail("Bank slot allowance limit reached.",409);
 const id=input.id.toLowerCase();
 await env.ORDERS.prepare("INSERT OR IGNORE INTO minecraft_bank_slot_orders(id,uid,units,created_at,updated_at) VALUES(?,?,?,?,?)").bind(id,uid,input.units,now,now).run();
 let row=await order(env,id);
 if(!row||row.uid!==uid||row.units!==input.units)fail("This checkout belongs to a different request.",409);
 if(row.status!=="pending")return {...status,orderStatus:row.status};
 let session;
 if(row.session_id)session=await stripe("checkout/sessions/"+row.session_id);
 else {
  const base="line_items[0][price_data]",returnUrl="https://princesstg-creations.com/pages/profile.html?minecraftBank="+id+"#tab-minecraft";
  session=await stripe("checkout/sessions",{mode:"payment",integration_identifier:"ptg_bank_slots_hqpxvral",client_reference_id:id,billing_address_collection:"required","automatic_tax[enabled]":"true","adaptive_pricing[enabled]":"false",success_url:returnUrl,cancel_url:returnUrl,
    "line_items[0][quantity]":String(row.units),[base+"[currency]"]:"usd",[base+"[unit_amount]"]:String(BANK_PRICE),[base+"[tax_behavior]"]:"exclusive",[base+"[product_data][name]"]:"Minecraft Bank +50 permanent slots",[base+"[product_data][tax_code]"]:env.MINECRAFT_BANK_TAX_CODE,
    "metadata[minecraft_bank_order]":id,"payment_intent_data[metadata][minecraft_bank_order]":id},"minecraft-bank-"+id);
  if(!checkoutId(session?.id)||session.livemode!==true||session.client_reference_id!==id||session.metadata?.minecraft_bank_order!==id)fail("Could not verify checkout session.",502);
  await env.ORDERS.prepare("UPDATE minecraft_bank_slot_orders SET session_id=?,updated_at=? WHERE id=? AND uid=? AND (session_id IS NULL OR session_id=?)").bind(session.id,now,id,uid,session.id).run();
  row=await order(env,id);
 }
 if(!checkoutId(session?.id)||row.session_id!==session.id||session.livemode!==true||session.client_reference_id!==id||session.metadata?.minecraft_bank_order!==id||session.mode!=="payment")fail("Mismatched checkout.",409);
 if(row.status!=="pending"||session.status==="complete")return {...status,orderStatus:row.status==="pending"?"processing":row.status};
 if(session.status!=="open"||typeof session.url!=="string"||!/^https:\/\/checkout\.stripe\.com\//.test(session.url))fail("Checkout is not open.",409);
 return {...status,checkoutUrl:session.url,orderStatus:"pending"};
}
function validateSession(row,session,intent){
 const base=row.units*BANK_PRICE;
 if(!checkoutId(session?.id)||session.livemode!==true||session.mode!=="payment"||session.status!=="complete"||session.payment_status!=="paid"||session.client_reference_id!==row.id||session.metadata?.minecraft_bank_order!==row.id||(row.session_id&&row.session_id!==session.id)||session.currency!=="usd"||session.amount_subtotal!==base||session.automatic_tax?.status!=="complete"||!uint(session.total_details?.amount_tax,0,1000000)||session.amount_total!==base+session.total_details.amount_tax||
 !intentId(intent?.id)||session.payment_intent!==intent.id||intent.livemode!==true||intent.status!=="succeeded"||intent.currency!=="usd"||intent.amount_received!==session.amount_total||intent.metadata?.minecraft_bank_order!==row.id||(row.payment_intent&&row.payment_intent!==intent.id))fail("Bank slot payment details did not match.",409);
}
async function settle(env,row,session,intent,stripe,{now=Date.now(),forceRevoked=false}={}){
 validateSession(row,session,intent);
 const cid=typeof intent.latest_charge==="string"?intent.latest_charge:intent.latest_charge?.id;
 if(!chargeId(cid))fail("Bank payment charge unavailable.",409);
 const charge=await stripe("charges/"+cid);
 if(charge.id!==cid||charge.payment_intent!==intent.id||charge.livemode!==true||charge.paid!==true||charge.currency!=="usd"||charge.amount!==intent.amount_received||!uint(charge.amount_refunded,0,charge.amount))fail("Bank payment charge mismatch.",409);
 const revoked=forceRevoked||charge.refunded===true||charge.amount_refunded>0||charge.disputed===true;
 // One immutable order row is the entitlement receipt. Replayed/out-of-order
 // events cannot increment it twice or revive a revoked order. Any refund or
 // dispute suspends this one pack order pending review; no game items deleted.
 const target=revoked?"revoked":"paid";
 await env.ORDERS.prepare("UPDATE minecraft_bank_slot_orders SET session_id=?,payment_intent=?,status=?,updated_at=? WHERE id=? AND (session_id IS NULL OR session_id=?) AND (payment_intent IS NULL OR payment_intent=?) AND status!='revoked'").bind(session.id,intent.id,target,now,row.id,session.id,intent.id).run();
 const current=await order(env,row.id);
 if(!current||current.session_id!==session.id||current.payment_intent!==intent.id)fail("Bank receipt already belongs to another payment.",409);
 return {status:current.status};
}
export async function bankSlotsCheckoutWebhook(env,stripe,sessionId,{now=Date.now(),failed=false}={}){
 if(!bankEntitlementsEnabled(env))fail("Bank entitlement ledger unavailable.",503);
 if(!checkoutId(sessionId))fail("Invalid bank checkout.",409);
 const session=await stripe("checkout/sessions/"+sessionId);
 const id=session?.metadata?.minecraft_bank_order;
 if(!uuid(id))return {status:"ignored"};
 const row=await order(env,id);if(!row)fail("Bank purchase receipt missing.",409);
 if(failed){
  if(session.id!==sessionId||session.livemode!==true||session.client_reference_id!==row.id||row.session_id&&row.session_id!==session.id)fail("Bank checkout mismatch.",409);
  if(session.payment_status!=="paid")await env.ORDERS.prepare("UPDATE minecraft_bank_slot_orders SET status='failed',updated_at=? WHERE id=? AND status='pending'").bind(now,id).run();
  return {status:"failed"};
 }
 if(session.payment_status!=="paid")return {status:"pending"};
 if(!intentId(session.payment_intent))fail("Bank payment incomplete.",409);
 const intent=await stripe("payment_intents/"+session.payment_intent);
 return settle(env,row,session,intent,stripe,{now});
}
export async function bankSlotsIntentWebhook(env,stripe,intent,{now=Date.now(),forceRevoked=false}={}){
 if(!bankEntitlementsEnabled(env))fail("Bank entitlement ledger unavailable.",503);
 const id=intent?.metadata?.minecraft_bank_order;
 if(!uuid(id))return {status:"ignored"};
 const row=await order(env,id);if(!row)fail("Bank purchase receipt missing.",409);
 if(!row.session_id)return {status:"pending"}; // checkout event will verify charge state
 const session=await stripe("checkout/sessions/"+row.session_id);
 if(session.payment_status!=="paid")return {status:"pending"};
 return settle(env,row,session,intent,stripe,{now,forceRevoked});
}
