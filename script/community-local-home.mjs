import {isLocalCommunity} from "./community-local-auth.mjs";
if(isLocalCommunity){
 const callout=document.querySelector(".ptg-install-callout");
 if(callout){
  const a=document.createElement("a");a.href=new URL("../pages/community-preview.html",import.meta.url);
  a.className="ptg-install-link";a.textContent="Community & Studio Preview";a.target="_top";callout.append(a);
 }
 void import("./site-global-chat.mjs");
}
