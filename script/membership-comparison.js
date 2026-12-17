import {TIERS,TIER_ORDER} from "./membership-tiers.mjs";
import {membershipArt} from "./membership-nav.js";
import {currentTier,defaultTierCopy,tierOffers,TIER_PERKS} from "./membership-presentation.mjs";
const voicePerks={
 "bubbles": [
  "The basics",
  "Your ElevenLabs voices and workspace usage",
  "Automatic speaker tags and script checks",
  "Import, export and save private drafts",
  "Add your own songs and cue them in scripts",
  "Generate speech and export MP3 or WAV"
 ],
 "flowey": [
  "Everything in Bubbles, plus",
  "Saved casts and pronunciation rules",
  "Per-line voice controls and alternate takes",
  "Reuse unchanged takes",
  "Trim, split, reorder, fade and add pauses",
  "Dialogue leveling, music ducking and WAV mixes"
 ],
 "aqualily": [
  "Everything in Flowey, plus",
  "Separate dialogue, music and sound-effect tracks",
  "Reusable project templates",
  "Timed captions, SRT/VTT and transcript-based edits",
  "Optional ElevenLabs sound effects and transcription",
  "Send projects to Video Studio"
 ],
 "marina": [
  "Everything in Aqualily, plus",
  "Batch generation with budgets and checkpoints",
  "Project versions and ZIP project packages",
  "Private review file export and import",
  "Export separate, time-aligned audio tracks",
  "Optional ElevenLabs dubbing"
 ]
};
const dollars=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}),money=c=>dollars.format(c/100);

const host=document.getElementById("tier-comparison"),refs=new Map();
const tabs=[document.getElementById("billing-monthly"),document.getElementById("billing-annual")];
const deepLink=location.hash.match(/^#pack-(flowey|aqualily|marina)-(monthly|annual)$/);
let annual=deepLink?.[2]==="annual";
function selectPeriod(next,focus=false){
 annual=next;
 for(const [index,tab] of tabs.entries()){
  const active=Boolean(index)===annual;
  tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;
 }
 host.setAttribute("aria-labelledby",tabs[Number(annual)].id);
 document.getElementById("billing-details").textContent=annual
  ?"Renews once a year on your anniversary. Pay for ten months and get the full year. Credits still arrive monthly."
  :"Renews on the same calendar date each month. If a month is shorter, it renews on its last day.";
 if(focus)tabs[Number(annual)].focus();
 showOffers();
}
for(const [index,tab] of tabs.entries()){
 tab.addEventListener("click",()=>selectPeriod(Boolean(index)));
 tab.addEventListener("keydown",event=>{
  const key=event.key;if(!["ArrowLeft","ArrowRight","Home","End"].includes(key))return;
  event.preventDefault();selectPeriod(key==="Home"?false:key==="End"?true:!annual,true);
 });
}
for(const tier of TIER_ORDER){
 const p=TIERS[tier],card=document.createElement("article");card.className="dp-card dp-tier";card.id="tier-"+tier;
 const img=document.createElement("img");img.src=membershipArt(tier);img.alt="";img.width=120;img.height=100;card.append(img);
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
 if(tier==="bubbles"){const free=document.createElement("strong");free.className="dp-price";free.textContent="Free";offers.append(free);}
 const price=document.createElement("strong");price.className="dp-price";
 const note=document.createElement("span");note.className="dp-tier-price-note";
 const buy=document.createElement("button");buy.type="button";
 if(tier!=="bubbles")offers.append(price,note,buy);
 function updateOffers(){
  if(tier==="bubbles")return;
  const {expected,available}=tierOffers(tier,host.catalog??[])[Number(annual)];
  price.textContent=money(expected.priceCents)+(annual?" / year":" / month");
  const savings=annual?"Save "+money(p.priceCents*12-expected.priceCents)+" vs. monthly. ":"";
  note.textContent=savings+(available?(host.membershipPayment==="elements"&&host.membershipAutoRenew?"Renews until canceled.":"Auto-renew checkout isn’t available on this Worker yet."):host.catalogState==="loading"?"Checking checkout…":annual?"This price isn’t available for checkout yet.":"Not currently listed.");
  buy.disabled=!available||host.membershipPayment!=="elements"||!host.membershipAutoRenew||!!host.checkoutBlocked;buy.textContent="Buy "+p.name;
  buy.setAttribute("aria-label","Buy "+p.name+" "+(annual?"annually":"monthly"));
  buy.onclick=()=>document.dispatchEvent(new CustomEvent("ptg:membership-buy",{detail:{id:expected.id,priceCents:expected.priceCents}}));
 }
 const studio=document.createElement("section");studio.className="dp-tier-studio";
 const studioTitle=document.createElement("h4");studioTitle.textContent="Starlight Voice Studio";
 const studioNote=document.createElement("p");studioNote.textContent=voicePerks[tier][0];
 const studioPerks=document.createElement("ul");
 for(const text of voicePerks[tier].slice(1)){const li=document.createElement("li");li.textContent=text;studioPerks.append(li);}
 studio.append(studioTitle,studioNote,studioPerks);
 card.append(h,badge,d,c,perks,studio,offers);host.append(card);refs.set(tier,{d,badge,updateOffers});
}
void import("./membership-descriptions.js").then(({watchMembershipCopy})=>watchMembershipCopy(({descriptions})=>{for(const [tier,{d}] of refs)d.textContent=descriptions[tier];})).catch(()=>{});
void import("./staff-membership.js").then(({watchSelfMembership})=>watchSelfMembership(state=>{const effective=currentTier(state);for(const [tier,{badge}] of refs)badge.hidden=!state.ready||!state.uid||tier!==effective;})).catch(()=>{});
function showOffers(){for(const {updateOffers} of refs.values())updateOffers();}
document.addEventListener("ptg:membership-catalog",showOffers);
selectPeriod(annual);
if(deepLink)document.getElementById("tier-"+deepLink[1])?.scrollIntoView({block:"start"});

// Keep the launch note until the AI Worker confirms that metered access is enabled.
fetch("https://princesstg-ai.transgirl1991.workers.dev/creative/status",{cache:"no-store",signal:AbortSignal.timeout(5000)})
 .then(r=>r.ok?r.json():null).then(state=>{
  if(state?.enabled===true)host.querySelectorAll("[data-creative-launch]").forEach(note=>note.remove());
 }).catch(()=>{});
