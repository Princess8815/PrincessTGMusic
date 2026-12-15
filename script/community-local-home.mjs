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
   const member=document.createElement("a");
   member.href=new URL("../pages/starlight-member-studio.html",import.meta.url);
   member.className="ptg-install-link";member.textContent="Member Voice Studio";
   member.target="_top";callout.append(member);
  }
 }
 void import("./site-global-chat.mjs");
}
