import {auth} from "./firebase.js";
import {closeMembershipPayment,mountMembershipPayment} from "./membership-payment.js";
import {tierLabel} from "./membership-presentation.mjs";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {digitalCatalogRequest,digitalRequest,digitalMode,digitalAvailable,money,packBenefit} from "./digital-packs-api.js";
const $=id=>document.getElementById(id),status=t=>{
 const panel=$("member-payment-panel");
 $(panel&&!panel.hidden?"member-payment-status":"digital-status").textContent=t;
};
const pendingKey=uid=>(digitalMode()==="live"?"ptg-digital-checkout-v1:":"ptg-digital-checkout-test-v1:")+(kind==="creative"?"creative:":"")+uid;
const root=document.querySelector("[data-digital-kind]"),kind=root.dataset.digitalKind,direct=root.hasAttribute("data-membership-upgrade"),creative=kind==="creative",inline=direct||creative,perPage=12;let packs=[],busy=false,pending=null,page=0,catalogLoaded=false,catalogError=false,membershipPayment=null,membershipAutoRenew=false,creditCatalogReady=false;
const sandbox=()=>digitalMode()==="test";
async function testBalance(){const el=$("digital-test-balance"),uid=auth.currentUser?.uid;el.hidden=!sandbox()||!auth.currentUser?.emailVerified||!digitalAvailable();if(el.hidden||creative){el.hidden=true;return;}try{const d=await digitalRequest("testBalance");if(auth.currentUser?.uid!==uid)return;el.textContent="TEST ONLY · "+(d.expiresAt&&Date.parse(d.expiresAt)>Date.now()?tierLabel(d.tier||"flowey")+" until "+new Date(d.expiresAt).toLocaleString():"Bubbles")+" · "+d.balance.toLocaleString()+" test Star Coins";}catch(e){el.textContent="Sandbox balance unavailable: "+e.message;}}
function remember(p){if(!p&&inline)closeMembershipPayment();pending=p;try{if(p)localStorage.setItem(pendingKey(auth.currentUser.uid),JSON.stringify(p));else if(auth.currentUser)localStorage.removeItem(pendingKey(auth.currentUser.uid));}catch{}}
function restore(uid){try{return JSON.parse(localStorage.getItem(pendingKey(uid))||"null");}catch{return null;}}
function cleanReturn(){const u=new URL(location.href);for(const k of ["digitalReturn","digitalCancel","session_id"])u.searchParams.delete(k);history.replaceState(null,"",u);}
function info(p){$("digital-info-title").textContent=p.name;$("digital-info-description").textContent=p.description;$("digital-info-benefit").textContent=packBenefit(p)+" · "+money(p.priceCents)+" + applicable tax";$("digital-info").showModal();}
function render(){
 if(!direct){const target=$("digital-"+kind);target.replaceChildren();const list=packs.filter(p=>p.kind===kind&&(kind!=="membership"||!p.tier)).sort((a,b)=>(a.days??a.coins??a.credits)-(b.days??b.coins??b.credits)||a.name.localeCompare(b.name));const totalPages=Math.max(1,Math.ceil(list.length/perPage));page=Math.max(0,Math.min(page,totalPages-1));const nav=$("digital-pages");nav.hidden=totalPages<=1;nav.querySelector("[data-page-prev]").disabled=page===0;nav.querySelector("[data-page-next]").disabled=page>=totalPages-1;nav.querySelector("[data-page-label]").textContent="Page "+(page+1)+" of "+totalPages+" · "+list.length+" packs";
  if(!list.length){const note=document.createElement("p");note.className="dp-muted";note.textContent=creative
   ?(!auth.currentUser?.emailVerified?"Sign in with a verified account to view your offer.":catalogError?"Could not load your Creative Credit offer.":!catalogLoaded?"Checking your Creative Credit offer…":!creditCatalogReady?"Credit purchases aren’t enabled in this environment yet.":"Extra Creative Credits are available to Aqualily, Marina, and staff.")
   :(catalogError?"Could not load the existing catalog. Use Refresh packs to retry.":!catalogLoaded?"Loading existing packs…":"No active packs in this category.");target.append(note);}
  for(const p of list.slice(page*perPage,(page+1)*perPage)){const card=document.createElement("article");card.className="dp-card";card.id="pack-"+p.id;const icon=document.createElement("span");icon.className="dp-pack-icon";icon.textContent=p.kind==="coins"?"★":"✦";
   const heading=document.createElement("h3");heading.tabIndex=-1;heading.textContent=p.name;heading.title=p.name;const benefit=document.createElement("p");benefit.textContent=packBenefit(p);
   const price=document.createElement("strong");price.className="dp-price";price.textContent=money(p.priceCents);
   const actions=document.createElement("div");actions.className="dp-actions";const buy=document.createElement("button"),details=document.createElement("button");buy.type=details.type="button";buy.textContent="Buy";details.textContent="Info";details.className="dp-secondary";details.setAttribute("aria-label","Info about "+p.name);buy.disabled=busy||!!pending;buy.onclick=()=>purchase(p);details.onclick=()=>info(p);actions.append(buy,details);card.append(icon,heading,benefit,price,actions);target.append(card);}
 }
 if(direct)broadcastCatalog();
 $("digital-dismiss").textContent=pending?.autoRenewConsent?"Cancel unfinished checkout":"Clear tracking";
 $("digital-recovery").hidden=!pending;$("digital-check").disabled=busy;$("digital-resume").disabled=busy||!pending?.packId;$("digital-dismiss").disabled=busy;
}
async function run(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){status(e.message);}finally{busy=false;render();}}
async function purchase(p){if(busy||pending)return;if(!auth.currentUser?.emailVerified){status("Sign in with a verified account to purchase a pack.");document.getElementById("auth-open")?.click();return;}
 if(!digitalAvailable()){status("Switch from the Firebase emulator to Live Firebase authentication to test Stripe sandbox checkout.");return;}
 if(!direct&&!confirm((sandbox()?"TEST MODE (no real charge): ":"")+"Buy "+p.name+" for "+money(p.priceCents)+" plus applicable tax? This is a one-time purchase."))return;
 const uid=auth.currentUser.uid;
 if(direct){
  const dialog=$("membership-renewal-consent");if(dialog.open)return;
  $("renewal-consent-terms").textContent=(sandbox()?"TEST MODE, no real charges. ":"")+p.name+" costs "+money(p.priceCents)
   +" plus applicable tax now and automatically renews each "+(p.days===365?"year":"month")+" on your billing anniversary.";
  dialog.returnValue="cancel";dialog.showModal();
  await new Promise(resolve=>dialog.addEventListener("close",resolve,{once:true}));
  if(dialog.returnValue!=="continue"||auth.currentUser?.uid!==uid||busy||pending)return;
 }
 remember({id:crypto.randomUUID(),packId:p.id,expectedPriceCents:p.priceCents,...(creative?{expectedCredits:p.credits,checkoutSurface:"elements"}:direct?{checkoutSurface:"elements",autoRenewConsent:true}:{})});resume();}
function resume(){return run(async()=>{const ref=pending,uid=auth.currentUser?.uid;if(!ref||!uid)return;status("Preparing secure Stripe checkout…");const result=await digitalRequest("start",{id:ref.id,packId:ref.packId,expectedPriceCents:ref.expectedPriceCents,expectedCredits:ref.expectedCredits,checkoutSurface:ref.checkoutSurface,autoRenewConsent:ref.autoRenewConsent});if(auth.currentUser?.uid!==uid||pending?.id!==ref.id)return;
 if(result.surface==="elements"){
  if(!inline){location.assign(new URL("upgrade-membership.html",location.href));return;}
  await mountMembershipPayment(result,{isCurrent:()=>auth.currentUser?.uid===uid&&pending?.id===ref.id,
   verify:()=>run(checkInternal),status,mode:digitalMode(),money});return;
 }
 if(result.url){if(ref.checkoutSurface==="elements")throw Error("This preview is not ready for integrated payment yet.");location.assign(result.url);return;}
 if(result.status==="expired"){remember(null);cleanReturn();status("Checkout expired. You can start another purchase.");return;}
 await checkInternal();});}
async function checkInternal(){const ref=pending,uid=auth.currentUser?.uid;if(!ref||!uid)return;status("Checking payment…");const result=await digitalRequest("status",{id:ref.id,sessionId:ref.sessionId});if(auth.currentUser?.uid!==uid||pending?.id!==ref.id)return;
 if(result.status==="fulfilled"){remember(null);cleanReturn();status((creative?(sandbox()?"Test payment confirmed! Your sandbox Creative Credits were added.":"Payment confirmed! Your purchased Creative Credits were added."):(sandbox()?"Test payment confirmed! Only your sandbox membership or test Star Coins were updated.":"Payment confirmed! Your membership or Star Coins have been added to your account."))+" Reference: "+ref.id);if(inline)$("digital-status").scrollIntoView({block:"center"});void testBalance();if(creative)void loadCreditWallet();}
 else if(result.status==="refund_review"){const id=pending.id;remember(null);cleanReturn();status("Purchase requires support review. Reference: "+id);}
 else if(result.status==="expired"||result.status==="canceled"){remember(null);cleanReturn();status("Checkout is closed. No payment benefit was issued.");}
 else status("Payment has not been confirmed. Resume checkout or check again.");
}
$("digital-check").onclick=()=>run(checkInternal);$("digital-resume").onclick=resume;
$("digital-dismiss").onclick=()=>run(async()=>{if(!pending)return;if(pending.autoRenewConsent){
  const ref=pending,uid=auth.currentUser?.uid;
  if(!confirm("Cancel this unfinished checkout? This does not cancel an active subscription."))return;
  await digitalRequest("abandonRecurringCheckout",{id:ref.id});
  if(auth.currentUser?.uid===uid&&pending?.id===ref.id){remember(null);cleanReturn();status("Unfinished checkout canceled.");}
  return;
 }
 if(!confirm("Stop tracking this checkout on this device? A payment that succeeds will still be credited to its original account. Do not start another purchase if you may already have paid."))return;remember(null);cleanReturn();status("Checkout tracking cleared. Contact support with your Stripe receipt if needed.");});
onAuthStateChanged(auth,user=>{
 if(inline)closeMembershipPayment();
 if(direct)$("membership-renewal-consent").close();
 if(creative){packs=[];catalogLoaded=false;creditCatalogReady=false;}
 pending=user?restore(user.uid):null;
 const q=new URLSearchParams(location.search),returned=q.get("digitalReturn"),canceled=q.get("digitalCancel");
 if(user?.emailVerified&&returned){remember({...(pending?.id===returned?pending:{}),id:returned,sessionId:q.get("session_id")});void run(checkInternal);}
 else if(user?.emailVerified&&canceled){if(!pending)remember({id:canceled});status("Checkout canceled in Stripe. Check payment status or resume your purchase.");}
 else if(!user&&(returned||canceled))status("Sign in to the account that started this purchase to check its status.");
 render();void testBalance();
 if(creative){void load();void loadCreditWallet();}
 if(direct&&!pending&&user?.emailVerified)void digitalRequest("subscription").then(result=>{
  if(auth.currentUser?.uid===user.uid&&!pending&&result.checkout){remember(result.checkout);render();status("You have an unfinished membership checkout. Resume it or cancel it before starting another.");}
 }).catch(()=>{});
});
async function loadCreditWallet(){
 const el=$("creative-purchased-balance"),uid=auth.currentUser?.uid;if(!el)return;
 el.hidden=true;if(!auth.currentUser?.emailVerified)return;
 try{const wallet=await digitalRequest("creativeWallet");if(auth.currentUser?.uid!==uid)return;
  el.textContent=(sandbox()?"TEST ONLY · ":"")+Number(wallet.purchasedRemaining).toLocaleString()+" purchased Creative Credits available";
  el.hidden=false;
 }catch{}
}
document.addEventListener("ptg:creative-credit-changed",()=>{if(creative)void loadCreditWallet();});
function broadcastCatalog(){
 const host=$("tier-comparison");if(!host)return;host.catalog=packs;host.membershipPayment=membershipPayment;host.membershipAutoRenew=membershipAutoRenew;host.catalogState=catalogError?"error":catalogLoaded?"ready":"loading";host.checkoutBlocked=busy||!!pending;document.dispatchEvent(new Event("ptg:membership-catalog"));
}
function showMembershipPack(id,interactive=false){
 if(direct||kind!=="membership"||!id)return false;
 const list=packs.filter(p=>p.kind===kind&&(kind!=="membership"||!p.tier)).sort((a,b)=>a.days-b.days||a.name.localeCompare(b.name)),index=list.findIndex(p=>p.id===id);
 if(index<0)return false;
 page=Math.floor(index/perPage);render();
 const card=$("pack-"+id);
 if(interactive){
  history.pushState(null,"","#pack-"+id);
  card?.querySelector("h3")?.focus({preventScroll:true});
 }
 card?.scrollIntoView({block:"start"});
 return true;
}
document.addEventListener("ptg:membership-buy",event=>{
 if(!direct||membershipPayment!=="elements"||!membershipAutoRenew||busy||pending)return;
 const pack=packs.find(p=>p.id===event.detail?.id&&p.kind==="membership"&&p.tier&&p.active&&p.priceCents===event.detail?.priceCents);
 if(pack)purchase(pack);
});
async function load(){
 const uid=auth.currentUser?.uid;
 if(creative&&!auth.currentUser?.emailVerified){status("Sign in to see your Creative Credit offer.");render();return;}
 try{const data=await (creative?digitalRequest("creativeCatalog"):digitalCatalogRequest());
 if(creative&&auth.currentUser?.uid!==uid)return;
 if(creative)creditCatalogReady=data.ready===true;
 if(!Array.isArray(data.packs))throw Error("Pack catalog is incomplete.");
 packs=data.packs;membershipPayment=data.membershipPayment??null;membershipAutoRenew=data.membershipAutoRenew===true;catalogLoaded=true;catalogError=false;page=0;broadcastCatalog();if(!creative||!pending)status(sandbox()?"Sandbox catalog · no real charges. Test credits are separate from your real account.":"One-time purchases. No automatic renewals or shipping.");if(!showMembershipPack(location.hash.match(/^#pack-([a-z0-9-]+)$/)?.[1]))render();}catch(e){if(creative&&auth.currentUser?.uid!==uid)return;packs=[];catalogLoaded=false;catalogError=true;broadcastCatalog();status("Pack catalog unavailable: "+e.message);render();}}
if(inline)$("member-payment-close").onclick=()=>{closeMembershipPayment();status("Payment form closed. Use Resume payment to continue the same checkout.");};
if(!direct){$("digital-pages").querySelector("[data-page-prev]").onclick=()=>{page--;render();};$("digital-pages").querySelector("[data-page-next]").onclick=()=>{page++;render();};}$("digital-refresh").onclick=load;render();if(!creative)void load();
