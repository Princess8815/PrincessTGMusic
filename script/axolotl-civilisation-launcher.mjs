
import {createPadReader} from "./axolotl-civilisation-controller.mjs?v=4";

import {SOLO_DIFFICULTIES} from "./axolotl-civilisation-solo-ai.mjs?v=rival-recon-1";
import {loadSoloFile,readSoloContinue,writeSoloContinue} from "./axolotl-civilisation-solo-files.mjs?v=cloud-backup-1";
import {currentCampaign,describeSolo,findLegacySoloCopies,freshCampaign,savedSoloPlan,replaceCampaign,SOLO_CITY,SOLO_CONTINUE,SOLO_PREVIOUS} from "./axolotl-civilisation-solo-campaign.mjs?v=saved-city-1";
import {SAVE_KEY,firestoreVillageStore} from "./axolotl-civilisation-saves.mjs";
import {firestoreSoloBackup,bindSoloCloud,canUseSoloCloud,soloCloudHost,SOLO_NEW_BACKUP} from "./axolotl-civilisation-solo-cloud.mjs?v=live-backup-1";
import {mountCivilisationPresence} from "./axolotl-civilisation-presence.mjs?v=player-count-2";

const root=document.querySelector("#civ-launcher");
const accountSavesEnabled=soloCloudHost(location.hostname);
const presence=mountCivilisationPresence(root,{isPlaying:()=>false});
const options=[...root.querySelectorAll("[data-server]")].filter(option=>!option.closest("[hidden]"));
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
const cloud=menu.querySelector("[data-solo-cloud]"), candidates=menu.querySelector("[data-solo-recovery]");
const removeLocal=menu.querySelector("[data-remove-local-solo]");
const accountLoad=menu.querySelector("[data-solo-account-load]");
let session=0, legacyAccess={}, cloudUser=null, backup=null;
for(const [key,mode] of Object.entries(SOLO_DIFFICULTIES))select.append(new Option(mode.name,key));
select.value="normal";
const describe=()=>{root.querySelector("#solo-mode-description").textContent=SOLO_DIFFICULTIES[select.value].description;};
select.addEventListener("change",describe);describe();
function openSolo(){
  const latest=currentCampaign(localStorage);
  resume.disabled=!latest;
  resume.textContent=latest?"Continue · "+SOLO_DIFFICULTIES[latest.difficulty??"normal"].name+(latest.clock?.pausedAt!=null?" (paused)":""):"Continue";
  const previous=readSoloContinue(localStorage,SOLO_PREVIOUS);
  restore.hidden=!previous;
  removeLocal.hidden=!readSoloContinue(localStorage,SOLO_CONTINUE);
  message.textContent=latest?"Continue: "+describeSolo(latest):"No local campaign yet. Find an older city, load a file, or start a new game.";
  if(!menu.open)menu.showModal();
}
function switchTo(snapshot,{newGame=false}={}){
  try{
    replaceCampaign(localStorage,snapshot);
    if(newGame)try{sessionStorage.setItem(SOLO_NEW_BACKUP,snapshot.id);}catch{}
    location.assign(SOLO_CITY);
  }
  catch(error){message.textContent=error.message+" Your old campaign was not replaced.";}
}
removeLocal.addEventListener("click",()=>{
  const target=readSoloContinue(localStorage,SOLO_CONTINUE);
  if(!target||!confirm("Permanently delete this browser’s current Solo save? The previous save, exported files, Firebase backups and other games stay unchanged."))return;
  const current=readSoloContinue(localStorage,SOLO_CONTINUE);
  if(!current||current.id!==target.id||current.savedAt!==target.savedAt){
    message.textContent="The current save changed. It was not deleted.";return;
  }
  try{
    localStorage.removeItem(SOLO_CONTINUE);
    bindSoloCloud(sessionStorage,null,null,null);
    if(localStorage.getItem(SOLO_CONTINUE)!==null)throw Error();
    openSolo();message.textContent="Deleted the current local Solo save. Other saves and accounts were not touched.";
  }catch{message.textContent="The current local save could not be deleted.";}
});
const restore=document.createElement("button");restore.type="button";restore.className="ptg-theme-exempt";restore.textContent="Resume previous campaign";restore.hidden=true;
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
menu.querySelector("[data-solo-new]").addEventListener("submit",event=>{
  event.preventDefault();
  const latest=currentCampaign(localStorage);
  if(latest&&!confirm("Start a new game with your saved city layout? Continue will switch to it. The current game will be kept under Resume previous campaign."))return;
  switchTo(freshCampaign(select.value,Date.now(),savedSoloPlan(localStorage,{latest,key:legacyAccess.key})),{newGame:true});
});
if(new URLSearchParams(location.search).has("solo"))openSolo();
cloud.addEventListener("click",async()=>{
  const token=session;
  candidates.replaceChildren();
  message.textContent="Checking for earlier cities without changing your current campaign.";
  cloud.disabled=true;
  try{
    const {list,cloudError}=await findLegacySoloCopies(localStorage,legacyAccess);
    if(token!==session||!menu.open)return;
    for(const {label,snapshot} of list){
      const row=document.createElement("li"), labelText=document.createElement("strong"), details=document.createElement("span"), use=document.createElement("button");
      labelText.textContent=label;details.textContent=describeSolo(snapshot);
      use.type="button";use.textContent="Open a copy";
      use.addEventListener("click",()=>{
        if(token===session&&confirm("Open this older city as a separate Solo campaign? The current campaign will be kept under Resume previous campaign."))switchTo(snapshot);
      });
      row.append(labelText,details,use);candidates.append(row);
    }
    message.textContent=list.length?"Found earlier saves. Nothing has been changed.":cloudError?"The older cloud save could not be reached. Nothing was changed.":legacyAccess.loadCloud?"No older Solo save found. You can still load a game file.":"No older browser save found. Sign in to check your earlier account city, or load a game file.";
  }finally{cloud.disabled=false;}
});
accountLoad.addEventListener("click",async()=>{
  const owner=cloudUser, store=backup, token=session;
  if(!owner||!store)return;
  accountLoad.disabled=true;message.textContent="Checking your Firebase save…";
  try{
    const result=await store.load(owner.uid);
    if(token!==session||!menu.open)return;
    if(!result){message.textContent="No Firebase backup yet. Open your existing game and choose Save to Firebase.";return;}
    const latest=currentCampaign(localStorage);
    if(latest&&!confirm("Open the Firebase copy? This browser’s current campaign will be kept under Resume previous campaign.")){
      message.textContent="Your current game and account backup are unchanged.";return;
    }
    replaceCampaign(localStorage,result.snapshot);
    bindSoloCloud(sessionStorage,owner.uid,result.manifest.campaignId,result.manifest.revision);
    location.assign(SOLO_CITY);
  }catch(e){if(token===session)message.textContent=e.message||"Couldn’t load your Firebase backup. The local game is unchanged.";}
  finally{if(token===session)accountLoad.disabled=false;}
});
const cdn="https://www.gstatic.com/firebasejs/13.2.0/";
Promise.all([import("./firebase.js"),import(cdn+"firebase-auth.js"),import(cdn+"firebase-firestore.js")]).then(([{auth,db,app,usingLocalFirebaseEmulators},{onAuthStateChanged,onIdTokenChanged},sdk])=>{
  if(!usingLocalFirebaseEmulators)onIdTokenChanged(auth,user=>{
    presence.connect(user);
    cloudUser=accountSavesEnabled&&canUseSoloCloud(user)?user:null;
    backup=cloudUser?firestoreSoloBackup(sdk,db):null;
    accountLoad.hidden=!cloudUser;accountLoad.disabled=false;
  });
  const store=firestoreVillageStore(sdk,db);
  onAuthStateChanged(auth,user=>{
    ++session;candidates.replaceChildren();cloud.disabled=false;
    const scope=app.options.projectId+(usingLocalFirebaseEmulators?"-preview":"");
    legacyAccess=user&&!user.isAnonymous?{key:SAVE_KEY+":"+scope+":"+encodeURIComponent(user.uid),
      ...(!usingLocalFirebaseEmulators?{loadCloud:()=>store.load(user.uid)}:{})}:{};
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
    const available=menu.open?[...menu.querySelectorAll("button,select,summary")].filter(el=>!el.hidden&&!el.disabled&&el.getClientRects().length):options;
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
