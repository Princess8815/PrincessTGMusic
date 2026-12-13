import {membershipPack} from "./membership-tiers.mjs";
import {watchOwnerRole} from "./staff-auth.js";
import {digitalAdminRequest,digitalAvailable,money,packBenefit} from "./digital-packs-api.js";
const $=id=>document.getElementById(id);let packs=[],owner=false,busy=false,editing=null,loaded=false;
const msg=t=>$("dp-admin-status").textContent=t;
const fixedPack=id=>{const match=/^(flowey|aqualily|marina)-(monthly|annual)$/.exec(id);return match?membershipPack(match[1],match[2]==="annual"):null;};
function setKind(){
 const member=$("dp-kind").value==="membership",fixed=member?fixedPack($("dp-id").value.trim()):null;
 $("dp-units-label").textContent=member?"Membership duration (days)":"Star Coins";$("dp-units").max=member?3650:100000000;
 $("dp-units").readOnly=$("dp-price").readOnly=!!fixed;
 if(fixed){$("dp-units").value=fixed.days;$("dp-price").value=(fixed.priceCents/100).toFixed(2);}
}
function fill(p){editing=p?.id||null;$("dp-id").value=p?.id||"";$("dp-id").readOnly=!!editing;$("dp-kind").value=p?.kind||"membership";$("dp-name").value=p?.name||"";$("dp-description").value=p?.description||"";$("dp-price").value=p?(p.priceCents/100).toFixed(2):"";$("dp-units").value=p?(p.days??p.coins):"";$("dp-tax").value=p?.taxCode||"";$("dp-active").checked=p?.active??false;setKind();}
function render(){const list=$("dp-admin-list");list.replaceChildren();for(const p of packs){const b=document.createElement("button");b.type="button";b.className="dp-admin-row";b.textContent=p.name+" · "+packBenefit(p)+" · "+money(p.priceCents)+(p.active?" · Active":" · Hidden");b.onclick=()=>fill(p);list.append(b);}if(!packs.length)list.textContent=loaded?"No packs in this catalog.":"Existing packs have not loaded. Click Refresh.";}
async function run(fn){if(!owner||busy)return;busy=true;$("dp-save").disabled=true;try{await fn();}catch(e){msg(e.message);}finally{busy=false;$("dp-save").disabled=!owner||!loaded;}}
async function load(){await run(async()=>{const d=await digitalAdminRequest("list");packs=d.packs;loaded=true;render();msg("LIVE catalog loaded. Edits affect real customer listings."+" "+packs.length+" saved pack(s).");});}
$("dp-kind").onchange=setKind;$("dp-id").oninput=setKind;
$("dp-prepare-tier").onclick=()=>{
 if(!owner||busy)return;
 const pack=membershipPack($("dp-tier-template").value,$("dp-term-template").value==="annual"),existing=packs.find(x=>x.id===pack.id);
 fill(existing||{...pack,active:false});
 msg(existing?"Existing listing loaded. Nothing was changed.":"Pack draft prepared. Choose a Stripe tax code; save it hidden or explicitly mark it available.");
};
$("dp-new").onclick=()=>fill(null);$("dp-refresh").onclick=load;
$("dp-form").onsubmit=event=>{event.preventDefault();void run(async()=>{
 const raw=$("dp-price").value.trim();if(!/^\d+(?:\.\d{1,2})?$/.test(raw))throw Error("Enter a price in USD with at most two decimal places.");
 const [whole,fraction=""]=raw.split("."),priceCents=Number(whole)*100+Number(fraction.padEnd(2,"0"));
 const kind=$("dp-kind").value,units=Number($("dp-units").value),pack={id:$("dp-id").value.trim(),kind,name:$("dp-name").value,description:$("dp-description").value,priceCents,taxCode:$("dp-tax").value.trim(),active:$("dp-active").checked,...(kind==="membership"?{days:units}:{coins:units})};
 if(!confirm("Save this pack"+(pack.active?" and make it available for real purchases":" as hidden")+"?"))return;
 const fixed=kind==="membership"?fixedPack(pack.id):null;if(fixed)Object.assign(pack,{tier:fixed.tier,priceCents:fixed.priceCents,days:fixed.days});
 const data=await digitalAdminRequest("save",{pack});packs=data.packs;render();fill(packs.find(p=>p.id===pack.id));msg("Live pack saved. Future real checkouts use the new details.");
 });};
$("dp-order-check").onclick=()=>run(async()=>{const data=await digitalAdminRequest("order",{id:$("dp-order-id").value.trim()});const o=data.order;$("dp-order-result").textContent="Order "+o.id+"\nAccount: "+o.uid+"\nPack: "+o.pack.name+" · "+packBenefit(o.pack)+" · "+money(o.pack.priceCents)+"\nStatus: "+o.status+(o.refundReview?" (manual review needed)":"")+"\nStripe session: "+(o.sessionId||"not started");});
fill(null);watchOwnerRole(ok=>{owner=ok===true;$("admin-main-tab-digital").hidden=!owner;$("dp-owner-content").hidden=!owner;$("dp-save").disabled=!owner||!loaded;if(!owner){loaded=false;packs=[];render();fill(null);$("dp-order-result").textContent="";if(ok===false&&document.getElementById("admin-main-tab-digital").getAttribute("aria-selected")==="true")document.querySelector('[data-admin-subtab="store:cds"]').click();}else if(digitalAvailable())void load();else msg("Select Live Firebase authentication to manage the live Stripe catalog.");});
