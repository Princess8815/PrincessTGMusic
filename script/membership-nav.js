// Keep the Upgrade navigation available even if Firebase or the promo fails.
export const membershipUrl=tier=>new URL("../pages/upgrade-membership.html"+(tier?"#tier-"+tier:""),import.meta.url);
export const membershipArt=tier=>new URL("../images/membership/"+tier+".svg",import.meta.url);
export function attachUpgradeLink(nav){
 if(nav.querySelector(".ptg-upgrade-link"))return;
 const a=document.createElement("a");a.href=membershipUrl();a.className="ptg-nav-link ptg-upgrade-link";
 for(const id of ["bubbles","label","marina"]){
  if(id==="label"){const label=document.createElement("span");label.textContent="Upgrade membership";a.append(label);continue;}
  const img=document.createElement("img");img.src=membershipArt(id);img.width=42;img.height=38;img.alt="";a.append(img);
 }
 nav.prepend(a);
}
