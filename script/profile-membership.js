import {auth} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {tierLabel} from "./membership-presentation.mjs";
import {TIERS} from "./membership-tiers.mjs";
import {memberStatus} from "./digital-packs-core.mjs";
import {digitalMode,digitalAvailable,digitalRequest} from "./digital-packs-api.js";
import {watchSelfMembership,selfMembership,previewMembership,membershipLookupError} from "./staff-membership.js";
const $=id=>document.getElementById(id);let state={ready:false};
function render(){
 const status=$("profile-membership-status"),remaining=$("profile-membership-remaining"),end=$("profile-membership-end"),note=$("profile-membership-override");
 if(!state.ready){status.textContent=state.error?"Unavailable":"Checking…";delete status.dataset.membership;delete status.dataset.tier;$("profile-membership-perks").textContent="";remaining.textContent=state.error?membershipLookupError(state):"";end.textContent="";note.hidden=true;return;}
 const m=selfMembership(state);
 $("profile-membership-label").textContent=previewMembership()?(state.staff?"Staff membership view:":"Live membership:"):"Membership:";
 status.textContent=tierLabel(m.tier);status.dataset.membership=m.status;status.dataset.tier=m.tier;
 $("profile-membership-perks").textContent=TIERS[m.tier].multiplier+"× Star Coins"+(m.status==="paid"?" · No ads · Offline music":" · With ads");
 if(m.actualStatus==="paid"){const seconds=Math.ceil(m.remainingMs/1000),days=Math.floor(seconds/86400),hours=Math.floor(seconds%86400/3600),minutes=Math.floor(seconds%3600/60);remaining.textContent=(state.staff?"Purchased time: ":"")+days+"d "+hours+"h "+minutes+"m "+seconds%60+"s remaining";end.textContent=(state.staff?"Purchased time expires ":"Expires ")+new Date(m.expiresAt).toLocaleString();}
 else{remaining.textContent=m.complimentary?"Complimentary staff membership. No expiration while active staff.":"No active purchased membership.";end.textContent=m.expiresAt?"Purchased membership expired "+new Date(m.expiresAt).toLocaleString():"";}
 note.hidden=!state.staff;
 if(!note.hidden)note.textContent=m.complimentary?(m.actualStatus==="paid"?"Complimentary staff membership remains active while you are staff.":"Included with your admin or owner role."):(previewMembership()?"Preview only: ":"")+"Bubbles view. Choose another plan in Admin → Accounts.";
}
watchSelfMembership(next=>{state=next;render();});
setInterval(()=>{if(state.ready)render();},1000);window.addEventListener("focus",render);
async function previewBalance(){const user=auth.currentUser,el=$("profile-test-membership");if(!el)return;el.hidden=digitalMode()!=="test"||!digitalAvailable()||!user?.emailVerified;if(el.hidden)return;try{const d=await digitalRequest("testBalance");if(auth.currentUser?.uid!==user.uid)return;const m=memberStatus(d.expiresAt);el.textContent="Sandbox membership (test only): "+(m.status==="paid"?tierLabel(d.tier||"flowey")+" until "+new Date(m.expiresAt).toLocaleString():"Bubbles")+" · "+d.balance.toLocaleString()+" test Star Coins (not real balance).";}catch(e){el.textContent="Sandbox balance unavailable: "+e.message;}}
onAuthStateChanged(auth,previewBalance);window.addEventListener("focus",previewBalance);
