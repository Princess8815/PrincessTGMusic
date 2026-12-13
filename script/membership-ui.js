import {watchSelfMembership} from "./staff-membership.js";
import {TIERS} from "./membership-tiers.mjs";
import {currentTier,promotionEligible,defaultTierCopy} from "./membership-presentation.mjs";
import {watchMembershipCopy} from "./membership-descriptions.js";
import {membershipUrl as url,membershipArt as art,attachUpgradeLink} from "./membership-nav.js";
import {hasVisibleDialog} from "./banner-ads-core.mjs";
export {currentTier};

const seenInMemory=new Set(),activeNavs=new WeakSet();
let copy=defaultTierCopy(),started=false,visibleOffer=null;
function updateCopy(){
 const d=document.getElementById("ptg-upgrade-dialog");
 if(!d||!visibleOffer)return;
 const {required,feature,promotion}=visibleOffer;
 d.querySelector("[data-title]").textContent=promotion?"Meet Aqualily":feature?feature+" requires "+TIERS[required].name:TIERS[required].name+" membership";
 d.querySelector("[data-desc]").textContent=copy[required];
}
export function upgradeDialog(required="flowey",{feature="",promotion=false}={}){
 if(!Object.hasOwn(TIERS,required)||required==="bubbles")required="flowey";
 let d=document.getElementById("ptg-upgrade-dialog");
 if(!d){
  d=document.createElement("dialog");d.id="ptg-upgrade-dialog";d.className="ptg-upgrade-dialog";d.setAttribute("aria-labelledby","ptg-upgrade-title");d.setAttribute("aria-describedby","ptg-upgrade-description");
  const img=document.createElement("img");img.width=112;img.height=100;img.alt="";
  const title=document.createElement("h2");title.id="ptg-upgrade-title";title.dataset.title="";
  const p=document.createElement("p");p.id="ptg-upgrade-description";p.dataset.desc="";
  const a=document.createElement("a");a.textContent="Compare memberships";
  const form=document.createElement("form");form.method="dialog";const close=document.createElement("button");close.textContent="Maybe later";close.className="ptg-theme-exempt";form.append(close);
  d.append(img,title,p,a,form);document.body.append(d);
 }
 if(!started){started=true;watchMembershipCopy(s=>{copy=s.descriptions;updateCopy();});}
 visibleOffer={required,feature,promotion};d.dataset.promotion=String(promotion);
 d.querySelector("img").src=art(required==="marina"||promotion?"marina":"bubbles");
 d.querySelector("a").href=url(required);
 updateCopy();
 if(!d.open)d.showModal();
 return d;
}
const promoKey=uid=>"ptg-first-upgrade:"+uid;
function alreadySeen(uid){if(seenInMemory.has(uid))return true;try{return localStorage.getItem(promoKey(uid))==="1";}catch{return false;}}
function recordSeen(uid){seenInMemory.add(uid);try{localStorage.setItem(promoKey(uid),"1");}catch{/* Storage can be disabled. */}}
function otherModal(){return hasVisibleDialog(document);}
export function attachUpgrade(nav){
 attachUpgradeLink(nav);
 if(activeNavs.has(nav))return;activeNavs.add(nav);
 let state=null,monitor=null;
 function maybePromote(){
  if(!promotionEligible(state)||alreadySeen(state.uid)||document.querySelector("#digital-recovery:not([hidden])")||new URLSearchParams(location.search).has("digitalReturn")||new URLSearchParams(location.search).has("digitalCancel"))return;
  if(otherModal()){
   monitor??=new MutationObserver(()=>{if(!otherModal()){monitor?.disconnect();monitor=null;maybePromote();}});
   monitor.observe(document.body,{subtree:true,attributes:true,attributeFilter:["open","hidden","aria-hidden","aria-modal"]});return;
  }
  upgradeDialog("aqualily",{promotion:true});recordSeen(state.uid);
 }
 watchSelfMembership(next=>{
  if(state?.uid!==next.uid){monitor?.disconnect();monitor=null;document.querySelector("#ptg-upgrade-dialog[data-promotion='true'][open]")?.close();}
  state=next;maybePromote();
 });
}
