import {auth} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {digitalRequest,digitalAvailable,digitalMode} from "./digital-packs-api.js";
import {tierLabel} from "./membership-presentation.mjs";

const $=id=>document.getElementById(id),panel=$("profile-membership-renewal"),button=$("profile-cancel-renewal"),
 dialog=$("profile-renewal-dialog"),summary=$("profile-renewal-summary");
let data=null,revision=0,busy=false;
const prefix=()=>digitalMode()==="test"?"SANDBOX ONLY · ":"";
const date=millis=>Number.isFinite(millis)&&millis>0?new Date(millis).toLocaleDateString():null;
function paint(result){
 data=result;
 const p=result.subscription,until=date(result.paidThrough),next=date(p?.periodEnd);
 panel.hidden=!p;
 button.hidden=!p?.autoRenew;
 button.disabled=busy;
 if(!p){summary.textContent="";return;}
 const period=p.interval==="year"?"annual":"monthly";
 summary.textContent=prefix()+tierLabel(p.tier)+" · "+period+". "+(p.autoRenew?
  ["past_due","unpaid","incomplete","paused"].includes(p.status)?"Payment needs attention. You can stop automatic charges below.":next?"Auto-renews on "+next+".":"Auto-renew is on."
  :"Auto-renew is off. No future subscription charges.")
  +(until?" Paid access through "+until+".":"");
}
async function refresh(){
 const uid=auth.currentUser?.emailVerified?auth.currentUser.uid:null;
 if(busy)return;
 const ticket=++revision;
 if(!uid||!digitalAvailable()){paint({subscription:null});return;}
 try{
  const result=await digitalRequest("subscription");
  if(revision===ticket&&auth.currentUser?.uid===uid)paint(result);
 }catch{
  if(revision===ticket&&auth.currentUser?.uid===uid&&data?.subscription)summary.textContent="Could not verify renewal status. Reload to try again.";
 }
}
onAuthStateChanged(auth,()=>{
 revision++;busy=false;dialog.close();paint({subscription:null});void refresh();
});
button.onclick=()=>{
 if(!data?.subscription?.autoRenew||busy||dialog.open)return;
 $("profile-renewal-confirm-text").textContent=(digitalMode()==="test"?"This applies only to the test subscription. ":"")
  +"Future subscription charges will stop. "+(date(data.paidThrough)?"You’ll keep paid access through "+date(data.paidThrough)+".":"Any time you already paid for stays on your account.");
 dialog.returnValue="back";dialog.showModal();
 const uid=auth.currentUser?.uid,ticket=revision;
 dialog.addEventListener("close",async()=>{
  if(dialog.returnValue!=="confirm"||revision!==ticket||auth.currentUser?.uid!==uid)return;
  busy=true;button.disabled=true;
  try{
   const result=await digitalRequest("cancelAutoRenewal",{confirmed:true});
   if(revision===ticket&&auth.currentUser?.uid===uid)paint(result);
  }catch(e){
   if(revision===ticket&&auth.currentUser?.uid===uid)summary.textContent="I couldn’t confirm cancellation. "+e.message;
  }finally{
   if(revision===ticket&&auth.currentUser?.uid===uid){busy=false;button.disabled=false;}
  }
 },{once:true});
};
