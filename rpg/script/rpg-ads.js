import {chooseHousePromo,renderHousePromo} from "../../script/house-promo.js";
import {LIVE_RPG_ADS,RPG_AD_ORIGIN,RPG_AD_PLACEMENTS,rpgAdMode,rpgAdPlacement} from "./rpg-ads-core.mjs";
import {AD_CLIENT,AD_SLOT,hasVisibleDialog,renderedElement} from "../../script/banner-ads-core.mjs";

const publicSite=location.origin===RPG_AD_ORIGIN||location.origin==="https://princesstgcreations.pages.dev";
const preview=new URLSearchParams(location.search).get("rpg-ad-preview")==="1";
const slots=[...document.querySelectorAll("[data-rpg-ad]")];
const standalone=document.documentElement.dataset.rpgStandalone!=null||
 document.querySelector("[data-rpg-console],#console-title,#rpg-console-title")!==null||
 !/^\/rpg(?:\/|\/index(?:\.html)?)?$/i.test(location.pathname);
if(slots.length&&!standalone&&window.top===window&&(preview||publicSite||LIVE_RPG_ADS&&location.origin===RPG_AD_ORIGIN)){
 void start().catch(()=>{}); // Ad settings must not hold up the game.
}

async function start(){
 const [{watchSelfMembership,selfMembership},{watchAdSettings}]=await Promise.all([
  import("../../script/staff-membership.js"),import("../../script/ad-settings.js")
 ]);
 const dialogSelector='dialog[open], [role="dialog"][aria-modal="true"]';
 const home=document.querySelector("main.home"),game=document.getElementById("game-screen");
 const layout=matchMedia("(min-width: 1180px) and (min-height: 830px)");
 const units=new Map(),houseCampaigns=new Map();
 let state=null,settings=null,scriptRequested=false,mode=null,placement=null;
 // Never enqueue until the slot is actually in view. No automatic refreshes.
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting||target.hidden||mode!=="live"||target.dataset.rpgAd!==placement||units.has(target))continue;
   const {width,height}=RPG_AD_PLACEMENTS[placement];
   const unit=document.createElement("ins");unit.className="adsbygoogle";
   unit.style.cssText="display:inline-block;width:"+width+"px;height:"+height+"px";
   unit.dataset.adClient=AD_CLIENT;unit.dataset.adSlot=AD_SLOT;target.querySelector(".rpg-ad-frame").replaceChildren(unit);units.set(target,unit);
   if(!scriptRequested){
    scriptRequested=true;
    const script=document.createElement("script");script.async=true;script.crossOrigin="anonymous";
    script.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+AD_CLIENT;
    script.addEventListener("error",()=>{for(const s of slots)s.dataset.rpgAdUnavailable="";render();},{once:true});
    document.head.append(script);
   }
   try{(window.adsbygoogle=window.adsbygoogle||[]).push({});}catch{target.dataset.rpgAdUnavailable="";render();}
  }
 });
 for(const s of slots)observer.observe(s);
 function render(){
  const dialogs=hasVisibleDialog(document)?[...document.querySelectorAll(dialogSelector)].filter(renderedElement).map(d=>d.id):[];
  mode=rpgAdMode({origin:location.origin,path:location.pathname,preview,standalone,embedded:window.top!==window,settings,state,status:state?.ready?selfMembership(state).status:null});
  placement=rpgAdPlacement({wide:layout.matches,gameActive:!game?.hidden||home?.hidden,visible:!document.hidden,dialogs});
  for(const s of slots){
   const next=mode&&s.dataset.rpgAd===placement&&s.dataset.rpgAdUnavailable==null;
   s.hidden=!next;
   if(next){
    s.dataset.rpgAdMode=mode;
    const slot=s.dataset.rpgAd;
    if(mode==="house"&&!houseCampaigns.has(s)){
     const label=s.querySelector(".rpg-ad-label");
     label.textContent="From PrincessTG Creations";s.setAttribute("aria-label","From PrincessTG Creations");
     const frame=s.querySelector(".rpg-ad-frame");
     renderHousePromo(frame,chooseHousePromo(location.pathname,slot==="title"?0:1),{format:slot==="title"?"compact":"tile"});
     houseCampaigns.set(s,true);
    }
   }
  }
 }
 const changes=new MutationObserver(render);
 for(const node of [home,game,...document.querySelectorAll("dialog,[role='dialog']")]){
  if(node)changes.observe(node,{attributes:true,attributeFilter:["open","hidden","aria-modal","aria-hidden"]});
 }
 document.addEventListener("visibilitychange",render);
 layout.addEventListener("change",render);
 watchAdSettings(next=>{settings=next.ready?next.settings:null;render();});
 watchSelfMembership(next=>{state=next;render();});
}
