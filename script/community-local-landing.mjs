import {isLocalCommunity,localCommunityRole} from "./community-local-auth.mjs";
if(isLocalCommunity){
 document.getElementById("community-local-setup").hidden=false;
 document.getElementById("community-local-tester").value=localCommunityRole;
 document.getElementById("community-access-note").textContent="Local sandbox: Friends, site chat, RPG chat, and studio tools on your VS Code Live Server.";
 document.getElementById("community-music-link").href="./local-music-preview.html";
 document.getElementById("community-video-link").href="./video-studio.html?communityLocal=1";
}
