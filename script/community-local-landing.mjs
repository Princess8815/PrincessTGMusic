import {isLocalCommunity,localCommunityRole} from "./community-local-auth.mjs";
if(isLocalCommunity){
 document.getElementById("community-local-setup").hidden=false;
 if(location.hostname!=="[::1]")document.getElementById("community-member-voice").hidden=false;
 document.getElementById("community-local-tester").value=localCommunityRole;
 for(const id of ["community-chat-demo-link","community-rpg-chat-demo-link"]){
  const link=document.getElementById(id),target=new URL(link.href);target.searchParams.set("tester",localCommunityRole);link.href=target;
 }
 document.getElementById("community-access-note").textContent="Local sandbox: Friends, site chat, RPG chat, and studio tools on your VS Code Live Server.";
 document.getElementById("community-music-link").href="./local-music-preview.html";
 document.getElementById("community-video-link").href="./video-studio.html?communityLocal=1";
}
