
import {createPadReader} from "./axolotl-civilisation-controller.mjs?v=4";

import {SOLO_DIFFICULTIES} from "./axolotl-civilisation-solo-ai.mjs";
import {loadSoloFile,readSoloContinue,writeSoloContinue} from "./axolotl-civilisation-solo-files.mjs";
import {currentCampaign,freshCampaign,replaceCampaign,SOLO_CITY,SOLO_CONTINUE,SOLO_PREVIOUS} from "./axolotl-civilisation-solo-campaign.mjs";
import {SAVE_KEY,firestoreVillageStore} from "./axolotl-civilisation-saves.mjs";

const root=document.querySelector("#civ-launcher");
const options=[...root.querySelectorAll("[data-server]")];
const status=root.querySelector("[data-server-status]");
for(const option of options){
  if(option.getAttribute("aria-disabled")!=="true")continue;
  option.addEventListener("click",()=>{
    status.hidden=false;
    status.textContent=option.dataset.server==="noStore"
      ?"Server 3 is locked. Its $2 entry is not available yet."
      :"Server 2 is locked until multiplayer opens.";
  });
}
const menu=root.querySelector("[data-solo-menu]"), message=menu.querySelector("[data-solo-title-status]");
const select=menu.querySelector("[data-solo-difficulty]"), resume=menu.querySelector("[data-solo-continue]"), pick=menu.querySelector("[data-solo-file]");
const cloud=menu.querySelector("[data-solo-cloud]");
let session=0;
for(const [key,mode] of Object.entries(SOLO_DIFFICULTIES))select.append(new Option(mode.name,key));
select.value="normal";
const describe=()=>{root.querySelector("#solo-mode-description").textContent=SOLO_DIFFICULTIES[select.value].description;};
select.addEventListener("change",describe);describe();
function openSolo(){
  const latest=currentCampaign(localStorage);
  resume.disabled=!latest;
  resume.textContent=latest?"Continue · "+SOLO_DIFFICULTIES[latest.difficulty??"normal"].name:"Continue";
  const previous=readSoloContinue(localStorage,SOLO_PREVIOUS);
  restore.hidden=!previous;
  if(!latest)message.textContent="No local campaign yet. Load a file or start a new game.";
  if(!menu.open)menu.showModal();
}
function switchTo(snapshot){
  try{replaceCampaign(localStorage,snapshot);location.assign(SOLO_CITY);}
  catch(error){message.textContent=error.message+" Your old campaign was not replaced.";}
}
const restore=document.createElement("button");restore.type="button";restore.textContent="Resume previous campaign";restore.hidden=true;
restore.addEventListener("click",()=>{const prior=readSoloContinue(localStorage,SOLO_PREVIOUS);if(prior)switchTo(prior);});
cloud.after(restore);
root.querySelector('[data-server="solo"]').addEventListener("click",event=>{event.preventDefault();openSolo();});
resume.addEventListener("click",()=>{
  const latest=currentCampaign(localStorage);
  if(!latest)return;
  try{writeSoloContinue(localStorage,SOLO_CONTINUE,latest);location.assign(SOLO_CITY);}
  catch(error){message.textContent=error.message;}
});
menu.querySelector("[data-solo-load]").addEventListener("click",()=>pick.click());
pick.addEventListener("change",async()=>{
  const file=pick.files?.[0];pick.value="";
  if(!file)return;
  try{const latest=await loadSoloFile(file);switchTo(latest);}
  catch(error){message.textContent=error.message;}
});
menu.querySelector("[data-solo-new]").addEventListener("submit",event=>{event.preventDefault();switchTo(freshCampaign(select.value,Date.now()));});
if(new URLSearchParams(location.search).has("solo"))openSolo();
const cdn="https://www.gstatic.com/firebasejs/13.2.0/";
Promise.all([import("./firebase.js"),import(cdn+"firebase-auth.js"),import(cdn+"firebase-firestore.js")]).then(([{auth,db,app,usingLocalFirebaseEmulators},{onAuthStateChanged},sdk])=>{
  const store=firestoreVillageStore(sdk,db);
  onAuthStateChanged(auth,user=>{
    ++session;
    cloud.hidden=!user||user.isAnonymous||usingLocalFirebaseEmulators;
    cloud.onclick=async()=>{
      const token=session;
      if(!user||cloud.hidden)return;
      cloud.disabled=true;
      try{
        const key=SAVE_KEY+":"+app.options.projectId+":"+encodeURIComponent(user.uid);
        const read=key=>{try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
        const device=read(key+":fresh-solo");
        const accountCopy=read(key);
        const old=device??(accountCopy?.dirty?accountCopy.state:null)??(await store.load(user.uid))?.state??accountCopy?.state;
        if(token!==session||!menu.open)return;
        if(!old){message.textContent="No older Solo save was found for this account.";return;}
        if(!confirm("Import your existing Solo city as a local Normal campaign? Your current Continue save will be kept under Resume previous campaign."))return;
        const empire=read(key+(device?":fresh-solo":"")+":empire")??{};
        switchTo({capital:old,empire,ai:{},difficulty:"normal",savedAt:Date.now()});
      }catch{message.textContent="Couldn't read the older cloud city. Your current game is unchanged.";}
      finally{cloud.disabled=false;}
    };
  });
}).catch(()=>{});
if(navigator.getGamepads){
  const read=createPadReader();
  const leave=()=>delete root.dataset.controller;
  root.addEventListener("pointerdown",leave);
  root.addEventListener("keydown",leave);
  function frame(time){
    requestAnimationFrame(frame);
    if(document.hidden||!document.hasFocus()){read(null,time);return;}
    let pad;
    try{pad=[...navigator.getGamepads()].find(p=>p?.connected&&p.mapping==="standard");}catch{return;}
    const action=read(pad,time);
    if(!action)return;
    const active=document.activeElement;
    if(!root.contains(active)&&active?.matches("a,button,input,select,textarea,[tabindex]"))return;
    const available=menu.open?[...menu.querySelectorAll("button,select")].filter(el=>!el.hidden&&!el.disabled&&el.getClientRects().length):options;
    const index=available.indexOf(active);
    root.dataset.controller="";
    if(action==="back"){if(menu.open)menu.close();else root.querySelector("header a").focus();return;}
    if(action==="activate"){
      if(index<0)available[0]?.focus();else if(active!==select)active.click();
      return;
    }
    if(["up","down","left","right"].includes(action)){
      const step=action==="right"||action==="down"?1:-1;
      if(active===select&&["left","right"].includes(action)){select.selectedIndex=(select.selectedIndex+step+select.options.length)%select.options.length;describe();return;}
      available[index<0?0:(index+step+available.length)%available.length]?.focus();
    }
  }
  requestAnimationFrame(frame);
}
