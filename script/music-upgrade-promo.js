const KEY="ptg-music-upgrade-shown-v1";
export const UPGRADE_GRACE_MS=3*60*60*1000;
export function claimUpgradePromo(storage,now=Date.now()){
 try{
  const previous=Number(storage.getItem(KEY));
  if(previous>0&&now-previous<UPGRADE_GRACE_MS)return false;
  storage.setItem(KEY,String(now));return true;
 }catch{return false;}
}
export function showMusicUpgrade(audio){
 const doc=audio.ownerDocument;
 if(!doc||doc.hidden||!audio.isConnected)return null;
 const container=doc.getElementById("ptg-mobile-player");
 try{if(!claimUpgradePromo(globalThis.localStorage))return null;}catch{return null;}
 const card=doc.createElement("aside");
 card.setAttribute("aria-label","Ad-free listening");
 card.style.cssText="box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.45rem .85rem;width:min(100%,32rem);padding:.42rem .65rem;margin:.3rem auto;background:#233646;color:#fff4de;border:1px solid #8ba3a6;border-radius:8px;font:600 .8rem/1.3 system-ui";
 const link=doc.createElement("a");link.href="/pages/upgrade-membership";link.textContent="Upgrade to remove ads";link.style.color="#ffe0a1";
 const close=doc.createElement("button");close.type="button";close.textContent="✕";close.setAttribute("aria-label","Dismiss upgrade message");close.style.cssText="min-width:36px;min-height:36px";
 close.addEventListener("click",()=>card.remove());
 card.append(link,close);
 if(container)container.prepend(card);else audio.after(card);
 return card;
}
