import {watchSelfMembership,setSelfMembership,selfMembership,previewMembership,membershipLookupError} from "./staff-membership.js";
import {tierLabel} from "./membership-presentation.mjs";
import {STAFF_TIER_OPTIONS} from "./staff-membership-core.mjs";
import {showAdminTestBanner} from "./banner-ads-core.mjs";
import {checkGameRewardStatus,rewardStatusText} from "./game-reward-status.js";
import {watchAdSettings} from "./ad-settings.js";
const $=id=>document.getElementById(id),panel=$("admin-self-membership"),badge=$("admin-self-membership-badge"),plans=$("admin-self-membership-plans"),note=$("admin-self-membership-note"),message=$("admin-self-membership-message");
let state={ready:false},busy=false,adConfig=null;
const buttons=Object.entries(STAFF_TIER_OPTIONS).map(([tier,mode])=>{
 const button=document.createElement("button");button.type="button";button.textContent=tierLabel(tier);
 button.disabled=true;button.setAttribute("aria-pressed","false");
 button.onclick=()=>void change(mode,tier);plans.append(button);return {tier,button};
});
function render(){
 const demo=$("admin-test-banner");demo.hidden=!(adConfig?.ready&&adConfig.settings.testBanners)||!showAdminTestBanner(state,state.ready?selfMembership(state).status:null);
 panel.hidden=!state.staff;
 if(panel.hidden)return;
 if(!state.ready){badge.textContent=state.error?"Unavailable":"Checking…";delete badge.dataset.membership;for(const {button} of buttons){button.disabled=true;button.setAttribute("aria-pressed","false");}note.textContent=state.error?membershipLookupError(state):"Checking membership permissions…";return;}
 const m=selfMembership(state);
 badge.textContent=tierLabel(m.tier);badge.dataset.membership=m.status;
 for(const {tier,button} of buttons){
  button.setAttribute("aria-pressed",String(tier===m.tier));
  button.disabled=busy||tier===m.tier&&state.override===STAFF_TIER_OPTIONS[tier];
 }
 note.textContent=(previewMembership()?"Preview only · ":"")+(m.complimentary?"Complimentary staff membership · No expiration while active staff.":"Bubbles view enabled.")+" Purchased membership: "+(m.actualStatus==="paid"?"Paid until "+new Date(m.expiresAt).toLocaleString():"Free")+". Your role and expiration are unchanged.";
}
watchAdSettings(next=>{adConfig=next;render();});
watchSelfMembership(next=>{if(state.uid!==next.uid)message.textContent="";state=next;render();});
async function change(mode,tier){if(busy||!state.ready||!state.staff)return;const uid=state.uid;busy=true;render();message.textContent="Saving…";try{await setSelfMembership(mode,uid);if(state.uid===uid){message.textContent=tierLabel(tier)+" selected.";document.dispatchEvent(new Event("ptg:membership-override-changed"));}}catch(e){if(state.uid===uid)message.textContent=e.message||"Unable to save membership mode.";}finally{busy=false;render();}}
setInterval(render,1000);

$("admin-check-game-rewards").onclick=async()=>{const el=$("admin-game-reward-status");el.textContent="Checking the live game Worker…";try{const result=await checkGameRewardStatus();const expected=state.ready?selfMembership(state).status:null;el.textContent=rewardStatusText(result)+(expected===result.membership?" Matches your toggle.":" Does NOT match your toggle.");}catch(e){el.textContent=e.message;}};
