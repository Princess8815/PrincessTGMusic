import {auth} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {SANDBOX_ORIGIN,SANDBOX_AI,SANDBOX_TEXT} from "./creative-sandbox-core.mjs";

const panel=document.getElementById("creative-sandbox-test");
if(panel&&location.origin===SANDBOX_ORIGIN){
 const status=document.getElementById("creative-sandbox-test-status"),run=document.getElementById("creative-sandbox-run");
 let uid=null,epoch=0;
 const api=async(path,user,input)=>{
  const headers={};
  if(user){headers.Authorization="Bearer "+await user.getIdToken();if(user.uid!==auth.currentUser?.uid)throw Error("Account changed.");}
  if(input)headers["Content-Type"]="application/json";
  const r=await fetch(SANDBOX_AI+"/creative/"+path,{method:input?"POST":"GET",headers,body:input?JSON.stringify(input):undefined,
   cache:"no-store",signal:AbortSignal.timeout(input?120000:15000)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(data.error||"The sandbox AI check could not connect.");
  return data;
 };
 onAuthStateChanged(auth,async user=>{
  const revision=++epoch;uid=null;panel.hidden=true;run.disabled=true;status.textContent="";
  if(!user?.emailVerified)return;
  try{
   const service=await api("status");
   if(service.mode!=="test"||service.enabled!==true)return;
   const balance=await api("balance",user);
   if(balance.mode!=="test"||revision!==epoch||auth.currentUser?.uid!==user.uid)return;
   uid=user.uid;panel.hidden=false;run.disabled=false;
  }catch{}
 });
 run.onclick=async()=>{
  const user=auth.currentUser,revision=epoch,stillCurrent=()=>revision===epoch&&auth.currentUser?.uid===user?.uid;
  if(!user||uid!==user.uid||run.disabled)return;
  run.disabled=true;status.textContent="Getting a test estimate…";
  let submitted=false;
  try{
   const [before,quote]=await Promise.all([api("balance",user),api("text/quote",user,SANDBOX_TEXT)]);
   if(!stillCurrent())return;
   if(before.mode!=="test"||!Number.isSafeInteger(quote.credits)||quote.credits<1||quote.credits>10)throw Error("Unexpected test estimate. No request was sent.");
   if(before.purchasedRemaining<quote.credits)throw Error("Not enough purchased sandbox credits.");
   if(!confirm("Run one real OpenAI test using up to "+quote.credits+" sandbox credits? OpenAI may bill your API project a fraction of a cent. No Stripe payment will be made.")){status.textContent="Test canceled.";return;}
   status.textContent="Sending one tiny text request…";submitted=true;
   const result=await api("text",user,{...SANDBOX_TEXT,requestId:crypto.randomUUID(),maxCredits:quote.credits});
   if(!stillCurrent())return;
   const after=await api("balance",user);
   if(!stillCurrent())return;
   document.dispatchEvent(new Event("ptg:creative-credit-changed"));
   const usage=before.purchasedRemaining-after.purchasedRemaining;
   status.textContent=usage===result.credits&&usage>0
    ?"Test passed: "+before.purchasedRemaining.toLocaleString()+" → "+after.purchasedRemaining.toLocaleString()+" purchased sandbox credits ("+usage+" used)."
    :"Request completed. The balance changed by "+usage+"; check Profile → Creative Credits history before testing again.";
  }catch(e){if(stillCurrent())status.textContent=e.message+(submitted?" Check your Creative Credit history before retrying.":"");}
  finally{if(stillCurrent())run.disabled=false;}
 };
}
