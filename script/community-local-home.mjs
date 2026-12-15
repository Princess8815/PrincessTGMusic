import {isLocalCommunity} from "./community-local-auth.mjs";
if(isLocalCommunity){
 const callout=document.querySelector(".ptg-install-callout");
 if(callout){
  const a=document.createElement("a");a.href=new URL("../pages/community-preview.html",import.meta.url);
  a.className="ptg-install-link";a.textContent="Community & Studio Preview";a.target="_top";callout.append(a);
  const host=globalThis.location?.hostname;
  if(host==="127.0.0.1"||host==="localhost"){
   const voice=document.createElement("a");
   voice.href=new URL("../pages/elevenlabs-rehearsal.html",import.meta.url);
   voice.className="ptg-install-link";
   voice.textContent="ElevenLabs Test";
   voice.target="_top";
   callout.append(voice);
  }
 }
 void import("./site-global-chat.mjs");
}
