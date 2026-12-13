// Stripe keeps card data inside its Payment Element. Never store its client secret.
const $=id=>document.getElementById(id);
let form=null,generation=0;
const value=(v,fallback)=>typeof v?.amount==="string"?v.amount:fallback;

export function closeMembershipPayment(){
 generation++;
 const old=form;form=null;
 try{old?.element?.destroy();}catch{}
 $("member-payment-form").onsubmit=null;
 $("member-payment-submit").disabled=true;
 $("member-payment-panel").hidden=true;
 $("member-payment-status").textContent="";
}
function stripeReady(){
 if(typeof window.Stripe==="function")return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const source=$("membership-stripe-script");
  if(!source){reject(Error("The secure payment form could not load."));return;}
  const cleanup=()=>{clearTimeout(timer);source.removeEventListener("load",done);source.removeEventListener("error",no);};
  const done=()=>{if(typeof window.Stripe!=="function"){no();return;}cleanup();resolve();};
  const no=()=>{cleanup();reject(Error("The secure payment form could not load. Try Resume payment."));};
  const timer=setTimeout(no,12000);
  source.addEventListener("load",done,{once:true});source.addEventListener("error",no,{once:true});
  if(typeof window.Stripe==="function")done();
 });
}

export async function mountMembershipPayment(data,{isCurrent,verify,status,mode,money}){
 if(data.surface!=="elements"||data.mode!==mode||!data.publishableKey?.startsWith("pk_"+mode+"_")||!data.clientSecret?.startsWith(data.sessionId+"_secret_"))throw Error("The payment form did not match this checkout.");
 closeMembershipPayment();
 const epoch=generation,current=()=>generation===epoch&&isCurrent();
 const panel=$("member-payment-panel"),pay=$("member-payment-submit");
 $("member-pay-mode").textContent=mode==="test"?"TEST MODE · No real payment.":"Secure checkout · USD";
 $("member-order-line").textContent=data.packName+" · "+money(data.priceCents);
 $("member-renewal-terms").textContent=data.autoRenew
  ?"Automatically renews each "+data.interval+" until canceled. Cancel in Profile to stop future charges."
  :"One-time payment.";
 $("member-pay-subtotal").textContent=money(data.priceCents);
 $("member-pay-tax").textContent="Calculated by Stripe";
 $("member-pay-total").textContent="Checking total…";
 pay.textContent="Pay";pay.disabled=true;panel.hidden=false;status("Loading secure payment form…");
 panel.scrollIntoView({block:"start"});
 await stripeReady();if(!current())return;
 const stripe=window.Stripe(data.publishableKey);
 if(typeof stripe.initCheckoutElementsSdk!=="function")throw Error("The secure payment form is unavailable. Check payment before retrying.");
 const checkout=stripe.initCheckoutElementsSdk({clientSecret:data.clientSecret,elementsOptions:{appearance:{theme:"night"},loader:"auto"}});
 const mounted={element:null,ready:false,submitting:false,locked:false,canConfirm:false};
 form=mounted;
 function apply(session){
  if(!current())return;
  const full=value(session?.total?.total,null);
  $("member-pay-subtotal").textContent=value(session?.total?.subtotal,money(data.priceCents));
  $("member-pay-tax").textContent=value(session?.total?.taxExclusive,"Calculated by Stripe");
  $("member-pay-total").textContent=full??"Checking total…";
  pay.textContent=full?"Pay "+full+(data.autoRenew?" and subscribe":""):"Pay";
  mounted.canConfirm=session?.canConfirm===true&&!!full;
  pay.disabled=!mounted.canConfirm||!mounted.ready||mounted.submitting||mounted.locked;
 }
 checkout.on("change",apply);
 const res=await checkout.loadActions();if(!current())return;
 if(res.type!=="success")throw Error("Stripe couldn’t open this payment. Use Resume payment to try again.");
 const {actions}=res,element=checkout.createPaymentElement();
 mounted.element=element;
 element.on("ready",()=>{if(current()){mounted.ready=true;apply(actions.getSession());status("Review the amount, then enter your payment details.");}});
 element.on("loaderror",()=>{if(current()){mounted.ready=false;pay.disabled=true;status("Stripe’s card form couldn’t load. Use Resume payment to try again.");}});
 element.mount("#member-payment-element");apply(actions.getSession());
 $("member-payment-form").onsubmit=async event=>{
  event.preventDefault();if(!current()||!mounted.canConfirm||!mounted.ready||mounted.submitting||mounted.locked)return;
  mounted.submitting=true;apply(actions.getSession());status("Confirming payment…");
  try{
   const result=await actions.confirm({redirect:"if_required"});if(!current())return;
   if(result.type==="error"){status(result.error?.message||"Payment wasn’t confirmed. Check your details and try again.");return;}
   mounted.locked=true;
   await verify();
  }catch{
   if(current()){mounted.locked=true;status("Payment status is unclear. Use Check payment before trying again.");}
  }finally{if(current()){mounted.submitting=false;apply(actions.getSession());}}
 };
}
