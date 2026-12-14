// First-party recommendations. No ad network, autoplay, timers or tracking.
export const HOUSE_ORIGIN="https://princesstg-creations.com";
const campaign=[
 {id:"music",topic:"Original music",title:"Turn up Starlight Rebellion",detail:"From quiet songs to heavy riffs. Find your next favorite.",cta:"Listen now",path:"/audioPlayer/"},
 {id:"games",topic:"Indie arcade",title:"Pick your next game",detail:"Try Fruity Paradise, hit the bowling lanes, or take on the chess bots.",cta:"Explore games",path:"/pages/games"},
 {id:"stories",topic:"Poetry & writing",title:"A little more starlight",detail:"Read original poetry from PrincessTG Creations at your own pace.",cta:"Read poems",path:"/pages/poems-home"},
];
export const HOUSE_PROMOS=Object.freeze(campaign.map(Object.freeze));
const dayOf=now=>Math.floor(now/86400000);
const canonical=p=>p.replace(/(?:\/index)?\.html$/i,"").replace(/\/$/,"").toLowerCase();
export function chooseHousePromo(path="/",slot=0,now=Date.now()){
 const current=canonical(path),choices=HOUSE_PROMOS.filter(a=>current!==canonical(a.path)&&!current.startsWith(canonical(a.path)+"/"));
 const idx=(dayOf(now)+slot)%choices.length;
 return choices[(idx+choices.length)%choices.length];
}
export const houseEligible=(s,status)=>!!s&&!s.error&&(!s.uid||s.ready&&s.active===true&&status==="free");
const art={
 music:'<circle cx="54" cy="52" r="35" fill="#190e30"/><circle cx="54" cy="52" r="29" fill="none" stroke="#76519b" stroke-width="2"/><circle cx="54" cy="52" r="22" fill="none" stroke="#53386f" stroke-width="2"/><circle cx="54" cy="52" r="13" fill="#f6aecc"/><circle cx="54" cy="52" r="3" fill="#42254e"/><path d="M32 43a24 24 0 0 1 15-14m13 50a27 27 0 0 0 18-14M87 28v20m8-15v11m8-16v20m8-15v10" fill="none" stroke="#e6b9ff" stroke-width="2.5" stroke-linecap="round"/>',
 games:'<path d="M23 76V35l10-14h43l11 12v36l6 7v7H23z" fill="#102c37" stroke="#99f4d3" stroke-width="2.5"/><path d="M34 32h41v27H34z" fill="#2b7773"/><path d="M43 43h13v7H43zm18-4h4v5h-4zm4 5h4v7h-4z" fill="#a6f6d9"/><path d="M35 68h41m-28 0v-7" stroke="#9ef0d5" stroke-width="3" stroke-linecap="round"/><circle cx="62" cy="68" r="2.5" fill="#ffd694"/><circle cx="71" cy="68" r="2.5" fill="#efa1d1"/><path d="M92 20v14m-7-7h14m1 31v10m-5-5h10" stroke="#f3d98b" stroke-width="2.5" stroke-linecap="round"/>',
 stories:'<path d="M62 54c-11-12-26-14-38-10v32c14-3 27 1 38 9 12-8 25-12 39-9V44c-12-4-28-2-39 10z" fill="#f7ccb8" stroke="#fff1cc" stroke-width="2"/><path d="M62 55v29m-29-28c9-1 17 1 22 5m-22 5c8-1 15 1 21 5m16-10c6-4 12-6 21-5m-20 15c7-4 13-6 20-5" stroke="#9d6374" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M62 13c-8 3-12 10-10 17 1 7 8 11 16 9-7 8-22 4-25-6-3-9 4-19 13-20zM78 19l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffe2ab"/>',
};
export function ensureHousePromoStyle(doc=document){
 if(doc.querySelector("link[data-ptg-house-promo]"))return;
 const link=doc.createElement("link");link.rel="stylesheet";link.href=new URL("../styles/house-promo.css",import.meta.url);
 link.dataset.ptgHousePromo="";doc.head.append(link);
}
export function renderHousePromo(host,offer,{format="banner"}={}){
 ensureHousePromoStyle(host.ownerDocument);
 const doc=host.ownerDocument;
 const el=(tag,cls,txt)=>{const node=doc.createElement(tag);node.className=cls;if(txt)node.textContent=txt;return node;};
 const card=el("a","ptg-house-promo");
 card.href=new URL(offer.path,HOUSE_ORIGIN);
 card.dataset.campaign=offer.id;card.dataset.format=format;
 const image=el("span","ptg-promo-art");image.setAttribute("aria-hidden","true");
 // These are static local paths; campaign text is inserted as text nodes.
 image.innerHTML='<svg viewBox="0 0 120 100" focusable="false"><circle cx="60" cy="50" r="41" fill="currentColor" opacity=".14"/><path d="M17 58C28 24 76 13 103 37M14 75C46 93 97 68 110 47" fill="none" stroke="currentColor" opacity=".34" stroke-width="1.5"/>'+art[offer.id]+'</svg>';
 const copy=el("span","ptg-promo-copy");
 copy.append(el("span","ptg-promo-brand","PrincessTG Creations · "+offer.topic),el("strong","ptg-promo-title",offer.title),el("span","ptg-promo-detail",offer.detail));
 const cta=el("span","ptg-promo-cta",offer.cta+" ↗");
 card.append(image,copy,cta);host.replaceChildren(card);return card;
}
