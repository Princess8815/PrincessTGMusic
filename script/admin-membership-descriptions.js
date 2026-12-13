import {auth} from "./firebase.js";
import {watchOwnerRole} from "./staff-auth.js";
import {TIER_ORDER} from "./membership-tiers.mjs";
import {MAX_TIER_COPY,defaultTierCopy,tierLabel,validateTierCopy} from "./membership-presentation.mjs";
import {membershipCopyEnvironment,saveMembershipCopy,watchMembershipCopy} from "./membership-descriptions.js";

const form=document.getElementById("membership-description-form");
const fields=form.querySelector("[data-membership-fields]"),save=form.querySelector("button[type=submit]"),status=form.querySelector("[role=status]");
let epoch=0,uid=null,ready=false,busy=false,dirty=false,stop=null;
const inputs=Object.fromEntries(TIER_ORDER.map(tier=>{
 const label=document.createElement("label"),input=document.createElement("textarea");
 label.className="dp-wide";label.textContent=tierLabel(tier);input.name=tier;input.required=true;input.maxLength=MAX_TIER_COPY;input.rows=2;
 label.append(input);fields.append(label);return [tier,input];
}));
function assign(values){for(const tier of TIER_ORDER)inputs[tier].value=values[tier];}
function update(){save.disabled=!uid||!ready||busy||!dirty;fields.disabled=!uid||!ready||busy;}
assign(defaultTierCopy());
form.addEventListener("input",()=>{dirty=true;update();});
watchOwnerRole(owner=>{
 const next=owner===true?auth.currentUser?.uid??null:null;if(uid===next)return;
 uid=next;const current=++epoch;stop?.();stop=null;ready=dirty=busy=false;form.hidden=!uid;status.textContent="";assign(defaultTierCopy());update();
 if(!uid)return;
 status.textContent="Loading "+membershipCopyEnvironment()+" descriptions…";
 stop=watchMembershipCopy(result=>{
  if(current!==epoch)return;
  ready=result.ready;if(!dirty)assign(result.descriptions);
  if(!busy&&!dirty)status.textContent=ready?(membershipCopyEnvironment()==="live"?"Edits change public membership copy. Billing and entitlements are separate.":"Preview copy only. Production copy is unchanged."):"Descriptions unavailable. Reload after the membership Firestore rules are installed.";
  update();
 });
});
form.addEventListener("submit",async event=>{
 event.preventDefault();if(save.disabled)return;
 const current=epoch;busy=true;update();status.textContent="Saving…";
 try{
  const values=validateTierCopy(Object.fromEntries(TIER_ORDER.map(tier=>[tier,inputs[tier].value])));
  await saveMembershipCopy(values,uid);if(current!==epoch)return;
  assign(values);dirty=false;status.textContent="Membership descriptions saved.";
 }catch(e){if(current===epoch)status.textContent=e.message||"Could not save descriptions.";}
 finally{if(current===epoch){busy=false;update();}}
});
