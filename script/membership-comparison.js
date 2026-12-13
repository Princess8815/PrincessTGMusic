import {TIERS,TIER_ORDER} from "./membership-tiers.mjs";
import {currentTier,defaultTierCopy,tierOffers,TIER_PERKS} from "./membership-presentation.mjs";
const dollars=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}),money=c=>dollars.format(c/100);

const host=document.getElementById("tier-comparison"),refs=new Map();
for(const tier of TIER_ORDER){
 const p=TIERS[tier],card=document.createElement("article");card.className="dp-card dp-tier";card.id="tier-"+tier;
 if(["bubbles","marina"].includes(tier)){const img=document.createElement("img");img.src=new URL("../images/membership/"+tier+".svg",import.meta.url);img.alt="";img.width=120;img.height=100;card.append(img);}
 const h=document.createElement("h3");h.textContent=p.name;
 const badge=document.createElement("span");badge.className="dp-tier-current";badge.textContent="Your tier";badge.hidden=true;
 const d=document.createElement("p");d.className="dp-tier-copy";d.textContent=defaultTierCopy()[tier];
 const c=document.createElement("p");c.textContent=p.multiplier+"× Star Coins"+(p.credits?" · "+p.credits.toLocaleString()+" Creative Credits/month":"");
 const perks=document.createElement("ul");
 for(const [label,comingSoon] of TIER_PERKS[tier]){
  const row=document.createElement("li");row.textContent=label;
  if(comingSoon){const note=document.createElement("small");note.className="dp-tier-soon";note.textContent="Coming soon";if(comingSoon==="creative")note.dataset.creativeLaunch="";row.append(" ",note);}perks.append(row);
 }
 const offers=document.createElement("div");offers.className="dp-tier-offers";
 function updateOffers(packs=[]){
  offers.replaceChildren();
  if(tier==="bubbles"){const free=document.createElement("strong");free.textContent="Free";offers.append(free);return;}
  for(const {annual,expected,available} of tierOffers(tier,packs)){
   const price=money(expected.priceCents)+" / "+(annual?"year":"month");
   const row=document.createElement(available?"a":"span");row.textContent=price;row.title=available?"See pack details and checkout":"Not currently listed";
   if(available){
    row.href="#pack-"+expected.id;row.addEventListener("click",event=>{
     if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
     const handled=!document.dispatchEvent(new CustomEvent("ptg:membership-pack",{cancelable:true,detail:{id:expected.id}}));
     if(handled)event.preventDefault();
    });
   }else row.append(" · Not currently listed");
   offers.append(row);
  }
 }
 updateOffers();
 card.append(h,badge,d,c,perks,offers);host.append(card);refs.set(tier,{d,badge,updateOffers});
}
void import("./membership-descriptions.js").then(({watchMembershipCopy})=>watchMembershipCopy(({descriptions})=>{for(const [tier,{d}] of refs)d.textContent=descriptions[tier];})).catch(()=>{});
void import("./staff-membership.js").then(({watchSelfMembership})=>watchSelfMembership(state=>{const effective=currentTier(state);for(const [tier,{badge}] of refs)badge.hidden=!state.ready||!state.uid||tier!==effective;})).catch(()=>{});
function showOffers(packs){for(const {updateOffers} of refs.values())updateOffers(packs);}
document.addEventListener("ptg:membership-catalog",event=>showOffers(event.detail?.packs));
if(host.catalog)showOffers(host.catalog);

// Keep the launch note until the AI Worker confirms that metered access is enabled.
fetch("https://princesstg-ai.transgirl1991.workers.dev/creative/status",{cache:"no-store",signal:AbortSignal.timeout(5000)})
 .then(r=>r.ok?r.json():null).then(state=>{
  if(state?.enabled===true)host.querySelectorAll("[data-creative-launch]").forEach(note=>note.remove());
 }).catch(()=>{});
